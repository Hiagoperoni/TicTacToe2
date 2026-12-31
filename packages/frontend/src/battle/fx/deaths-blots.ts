/**
 * Como os borrões perdem (SPEC-040 §2.3). Pedido do dono: tinta se resolve com pano. Os olhos sempre
 * ficam por último, porque é neles que se vê o susto.
 */

import type { Death } from './death-kit';
import { FLOOR, GONE, ana, arrive, beat, foe, party, play, thing, type HeroCue } from './finale-kit';
import { PIECES_5 } from './set-pieces-5';
import { band, part, spotAt, type Mid } from './skit';

/** Mostra o desenho só entre `left`% e `100 − right`% da largura: é o pano passando. */
const wiped = (left: number, right: number): Keyframe => ({ clipPath: `inset(-20% ${right}% -20% ${left}%)` });
const WHOLE = wiped(-20, -20);
const X = 0.32;
/** O mesmo caminho, visível só entre dois momentos. */
const seen = (path: readonly Mid[], from: number, to: number): Mid[] =>
  path.map(([offset, dx, dy, turn = 0, sx = 1, sy = sx, extra]) => [offset, dx, dy, turn, sx, sy, offset >= from && offset < to ? (extra ?? {}) : { ...extra, ...GONE }]);
/** Treme de medo, inteiro, de `from` a `to`. */
const scared = (from: number, to: number, extra: Keyframe = WHOLE): Mid[] => Array.from({ length: 7 }, (_, i): Mid => [from + ((to - from) * i) / 6, X + (i % 2 === 0 ? 0.02 : -0.02), 0, i % 2 === 0 ? 2 : -2, 0.96, 1.04, extra]);

/** As mãos dela: vai e volta com o pano. */
const RAG: readonly Mid[] = [
  [0, -0.34, 0.1, 0, 0.3], [0.22, -0.34, 0.1, 0, 0.3], [0.26, -0.3, -0.14, -14, 0.62], [0.32, -0.3, -0.1, 12, 0.62], [0.36, -0.36, -0.2, -20, 0.62],
  [0.4, -0.16, -0.16, 0, 0.7, 0.5], [0.52, 0.86, -0.12, 30, 0.7, 0.5], [0.56, 0.92, 0.14, 40, 0.66],
  [0.58, 0.86, 0.36, 10, 0.7, 0.5], [0.7, -0.18, 0.38, -30, 0.7, 0.5], [0.76, -0.24, 0.1, -10, 0.62], [0.86, -0.1, -0.5, -30, 0.7], [0.93, X, 0.34, 0, 0.9, 0.5], [0.97, X, 0.32, 4, 0.78, 0.6], [1, X, 0.32, 0, 0.78, 0.62],
];
const reach = (at: number, x: number, turn = 8): HeroCue => ['strike', at, x, FLOOR, turn, 0.88];

/** Borrão: duas passadas de pano e sobram dois olhos, que procuram a saída. A terceira resolve. */
export const BLOT_DEATH: Death = {
  fall: play([
    thing(PIECES_5.smear, [[0, X, -0.12, 0, 1, 1, { ...GONE, ...wiped(0, 100) }], [0.4, X, -0.12, 0, 1.2, 1, { opacity: 0.8, ...wiped(0, 100) }], [0.52, X, -0.12, 0, 1.2, 1, { opacity: 0.8, ...wiped(0, 0) }], [0.6, X, -0.12, 0, 1.2, 1, { ...GONE, ...wiped(0, 0) }], [1, X, -0.12, 0, 1.2, 1, { ...GONE, ...wiped(0, 0) }]]),
    thing((s) => part(s, band(s.poses.hit, 18)), [...scared(0.12, 0.56), [0.59, X, 0, 0, 1, 1, wiped(-20, -20)], [0.69, X, 0, 0, 1, 1, wiped(-20, 110)], [1, X, 0, 0, 1, 1, wiped(-20, 110)]], true),
    thing((s) => part(s, band(s.poses.idle, 0, 13)), [...scared(0.12, 0.38), [0.41, X, 0, 0, 1, 1, wiped(0, -20)], [0.51, X, 0, 0, 1, 1, wiped(110, -20)], [1, X, 0, 0, 1, 1, wiped(110, -20)]], true),
    thing((s) => part(s, band(s.poses.idle, 13, 18)), [
      ...scared(0.12, 0.68, {}), [0.71, X, -0.1, 0, 1, 1.1], [0.75, X, 0.3, 0, 1.16, 0.7], [0.78, X, 0.28, 0, 1],
      [0.8, X - 0.12, 0.28, -4], [0.84, X - 0.12, 0.28, -4], [0.86, X + 0.12, 0.28, 4], [0.9, X + 0.12, 0.28, 4], [0.93, X, 0.36, 0, 1.3, 0.3], [0.94, X, 0.36, 0, 1.3, 0.2, GONE], [1, X, 0.36, 0, 1.3, 0.2, GONE],
    ], true),
    ana([...arrive('ready'), ['up', 0.27, -0.6, FLOOR, -4, 0.85], ['up', 0.36, -0.64, FLOOR, -10, 0.85], reach(0.4, -0.5), reach(0.52, 0.16, 12), reach(0.58, 0.18, 6), reach(0.7, -0.5, -6), ['smug', 0.76, -0.56, FLOOR, 0, 0.85], ['up', 0.86, -0.46, FLOOR - 0.14, -8, 0.88], reach(0.93, -0.2, 14), ['strike', 1, -0.22, FLOOR, 10, 0.88]]),
    thing(PIECES_5.rag, seen(RAG, 0.26, 0.93)),
    thing(PIECES_5.inked, seen(RAG, 0.93, 2)),
  ], (crew, s) => {
    beat(crew, s, [0.42, 0.46, 0.5], (i, p) => crew.debris.burst('ink', p(0.1 + i * 0.3, -0.16), 7, 3.6));
    beat(crew, s, [0.6, 0.64, 0.68], (i, p) => crew.debris.burst('ink', p(0.6 - i * 0.3, 0.36), 8, 3.6));
    beat(crew, s, [0.54, 0.72], (i, p) => crew.debris.burst('spark', p(X, i === 0 ? -0.1 : 0.3), 6, 2.6));
    beat(crew, s, [0.93], (_, p) => {
      crew.debris.burst('ink', p(X, 0.38), 22, 5);
      crew.shake(2.6);
    });
  }),
  // O papel brilha. No pano, ele ainda olha em volta, até ela torcer.
  end: play([
    thing(PIECES_5.inked, [[0, X, 0.32, 0, 0.78, 0.62], [0.14, 0.02, -0.2, -10, 0.86], ...Array.from({ length: 6 }, (_, i): Mid => [0.22 + i * 0.07, 0.02, -0.16, i % 2 === 0 ? 24 : -24, i % 2 === 0 ? 0.4 : 0.52, 1.02]), [0.66, 0, -0.2, 6, 0.7], [1, 0, -0.2, -6, 0.7]]),
    ana([['strike', 0, -0.22, FLOOR, 10, 0.88], ['up', 0.12, -0.36, FLOOR, 0, 0.85], ...Array.from({ length: 6 }, (_, i): HeroCue => ['ready', 0.22 + i * 0.07, -0.36 + (i % 2 === 0 ? 0.015 : -0.015), FLOOR, i % 2 === 0 ? 3 : -3, 0.85]), ['smug', 0.64, -0.4, FLOOR, 0, 0.85], ['cheer', 0.74, -0.4, FLOOR - 0.12, 4, 0.85], ['cheer', 0.86, -0.4, FLOOR, 0, 0.85], ['cheer', 1, -0.4, FLOOR, 0, 0.85]], false),
  ], (crew, s) => {
    crew.debris.ring(spotAt(s, X, 0.2), s.w * 0.7, 'y');
    beat(crew, s, [0.02, 0.18, 0.36], (i, p) => crew.debris.burst('spark', p(X + [0, 0.3, -0.1][i]!, [0.1, -0.1, 0.36][i]!), 9, 3));
    beat(crew, s, [0.24, 0.31, 0.38, 0.45, 0.52], (_, p) => crew.debris.burst('ink', p(0.02, 0.24), 5, 1.6));
  }),
};

/** Grande Borrão: não há pano que chegue. Balde de água primeiro, esfregão depois, e ele vai no balde. */
export const BIG_BLOT_DEATH: Death = {
  fall: play([
    foe([
      ['cast', 0.12, X, 0, 0, 1], ['cast', 0.24, X, -0.06, 0, 1.1, 1.16], ['cast', 0.3, X, 0, 0, 1.16, 1], ['cast', 0.4, X, -0.03, 0, 1.1, 1.12],
      // Encharcou: amolece, escorre e vira poça.
      ['hit', 0.5, X + 0.08, 0, 7, 1, 1.02], ['hit', 0.56, X, 0.06, 0, 1.12, 0.88], ['hit', 0.64, X, 0.24, 0, 1.3, 0.5], ['hit', 0.69, X, 0.32, 0, 1.4, 0.36, WHOLE],
      ['hit', 0.78, X, 0.34, 0, 1.4, 0.32, wiped(30, -20)], ['hit', 0.84, X, 0.34, 0, 1.4, 0.32, wiped(45, -20)], ['hit', 0.93, X, 0.34, 0, 1.4, 0.32, wiped(110, -20)], ['hit', 1, X, 0.34, 0, 1.4, 0.32, wiped(110, -20)],
    ], true),
    thing(PIECES_5.wave, [[0, -0.2, -0.3, 0, 0.3, 0.3, GONE], [0.41, -0.2, -0.36, 0, 0.3, 0.3, GONE], [0.43, -0.1, -0.38, -10, 0.5], [0.5, 0.3, -0.12, 10, 1.1], [0.56, 0.36, 0.3, 0, 1.6, 0.4], [0.62, 0.36, 0.42, 0, 2, 0.12, GONE], [1, 0.36, 0.42, 0, 2, 0.12, GONE]]),
    ana([...arrive('ready'), ['up', 0.32, -0.64, FLOOR, -10, 0.85], ['up', 0.4, -0.68, FLOOR, -14, 0.85], ['strike', 0.45, -0.52, FLOOR - 0.04, 12, 0.9], ['smug', 0.58, -0.62, FLOOR, 0, 0.85], ['ready', 0.67, -0.6, FLOOR, 0, 0.85], reach(0.72, -0.5), reach(0.78, -0.24, 12), reach(0.84, -0.3, 2), reach(0.93, 0.1, 12), ['strike', 1, 0.08, FLOOR, 8, 0.88]]),
    thing(PIECES_5.bucket, [[0, -0.5, 0.1, 0, 0.3, 0.3, GONE], [0.22, -0.5, 0.1, 0, 0.3, 0.3, GONE], [0.26, -0.46, 0, 0, 0.6], [0.38, -0.56, -0.44, -20, 0.6], [0.44, -0.28, -0.4, 100, 0.64], [0.52, -0.28, -0.36, 110, 0.6], [0.62, -0.9, 0.3, 360, 0.62], [1, -0.98, 0.3, 360, 0.62]]),
    thing(PIECES_5.mop, [[0, -0.4, 0, 0, 0.4, 0.4, GONE], [0.62, -0.4, 0, 0, 0.4, 0.4, GONE], [0.66, -0.36, -0.06, -8, 0.8], [0.7, -0.22, 0.08, -14, 0.8], [0.78, 0.16, 0.1, 16, 0.8], [0.84, 0.02, 0.1, -12, 0.8], [0.93, 0.92, 0.1, 18, 0.8], [1, 0.9, 0.06, 6, 0.8]]),
  ], (crew, s) => {
    beat(crew, s, [0.26, 0.4], (i, p) => {
      crew.debris.burst('ink', p(X, 0), 10 + i * 6, 4);
      crew.shake(1.4 + i);
    });
    beat(crew, s, [0.5, 0.55], (i, p) => {
      crew.debris.burst('drop', p(0.3, i === 0 ? -0.2 : 0.1), 34 - i * 12, 6);
      crew.debris.burst('ink', p(0.3, 0.1), 14, 5);
      crew.debris.ring(p(0.3, 0), s.w * 0.7, 'c');
      crew.shake(4 - i * 2);
    });
    beat(crew, s, [0.74, 0.79, 0.86, 0.91], (i, p) => crew.debris.burst(i % 2 === 0 ? 'ink' : 'drop', p([0, 0.2, 0.2, 0.7][i]!, 0.38), 8, 3));
    beat(crew, s, [0.95], (_, p) => crew.debris.burst('spark', p(0.2, 0.3), 9, 3));
  }),
  // Ele ainda põe a cabeça para fora do balde. O esfregão põe de volta.
  end: play([
    thing((s) => part(s, band(s.poses.idle, 4, 19)), [[0, 0.36, 0.3, 0, 0.3, 0.3, GONE], [0.2, 0.36, 0.3, 0, 0.44, 0.3, GONE], [0.26, 0.36, 0.02, 0, 0.5, 0.56], [0.32, 0.36, 0.06, 0, 0.5], [0.36, 0.34, 0.06, -8, 0.5], [0.42, 0.34, 0.06, -8, 0.5], [0.46, 0.38, 0.06, 8, 0.5], [0.5, 0.38, 0.06, 8, 0.5], [0.54, 0.36, 0.24, 0, 0.56, 0.3], [0.56, 0.36, 0.3, 0, 0.5, 0.2, GONE], [1, 0.36, 0.3, 0, 0.5, 0.2, GONE]]),
    thing(PIECES_5.bucket, [[0, -0.98, 0.3, 0, 0.62], [0.04, -0.6, -0.1, 0, 0.7], [0.1, 0.36, 0.28, 0, 0.96, 0.74], [0.16, 0.36, 0.26, 0, 0.86], [0.24, 0.36, 0.26, 3, 0.86], [0.5, 0.36, 0.26, -2, 0.86], [0.55, 0.36, 0.28, 0, 0.94, 0.78], [0.62, 0.36, 0.26, 0, 0.86], [1, 0.36, 0.26, 0, 0.86]]),
    ana([['strike', 0, 0.08, FLOOR, 8, 0.88], ['step', 0.08, -0.3, FLOOR - 0.12, -6, 0.88], ['smug', 0.16, -0.5, FLOOR, 0, 0.85], ['ready', 0.34, -0.5, FLOOR, 0, 0.85], ['up', 0.46, -0.4, FLOOR - 0.1, -8, 0.88], ['strike', 0.54, -0.3, FLOOR, 12, 0.88], ...party(0.68, -0.5).slice(1)], false),
    thing(PIECES_5.mop, [[0, 0.9, 0.06, 6, 0.8], [0.1, -0.1, -0.2, -20, 0.8], [0.34, -0.2, -0.06, -8, 0.8], [0.46, 0.2, -0.76, 0, 0.8], [0.54, 0.36, -0.3, 0, 0.8, 0.74], [0.62, 0.36, -0.3, 0, 0.8], [1, 0.36, -0.3, 6, 0.8]]),
  ], (crew, s) => {
    beat(crew, s, [0.1, 0.24, 0.54], (i, p) => {
      crew.debris.burst(i === 1 ? 'ink' : 'drop', p(0.36, 0), 12 + i * 5, 4);
      crew.shake(1 + i);
    });
    beat(crew, s, [0.66, 0.8], (i, p) => crew.debris.burst('spark', p(0.1 + i * 0.6, 0.34), 9, 3));
  }),
};

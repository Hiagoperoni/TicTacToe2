/** Quando a Dona Ana perde (SPEC-030 §2.5): cada chefe a tira de cena do jeito dele. */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { FLOOR, GONE, ana, arrive, beat, enterFoe, foe, gloat, play, shiver, thing, type HeroCue } from './finale-kit';
import { PROP } from './props';
import { PIECES } from './set-pieces';
import { clip } from './death-kit';
import { zigzag } from './shows';
import { WINS_2 } from './wins-2';
import { WINS_3 } from './wins-3';
import { spotAt, type Mid, type Skit } from './skit';

const X = -0.4;
const came = arrive('stand', X);

export const WINS: Readonly<Record<EnemyId, Skit>> = {
  // Rabisca por cima dela inteira e assina embaixo, todo orgulhoso.
  aprendiz: play([
    ana([...came, ...shiver(0.34, 0.74, 9), ['hurt', 0.8, X, FLOOR + 0.1, 0, 1, 0.7], ['hurt', 1, X, FLOOR + 0.1, 0, 1, 0.7]]),
    foe([['idle', 0.12, 0.5, -0.1, 0, 0.8], ['cast', 0.28, 0.1, -0.4, 30, 0.8], ...Array.from({ length: 9 }, (_, i) => ['cast', 0.34 + i * 0.05, X + 0.28 + (i % 2 === 0 ? -0.3 : 0.3), -0.42 + i * 0.09, 34 + (i % 2 === 0 ? -8 : 8), 0.8] as const), ...gloat(0.82, 1, 4, 0.6, 0.86)], true),
  ], (crew, s) => {
    crew.debris.draw(zigzag(spotAt(s, X, 0.06), s.w * 0.8, s.w * 0.86, 12), 'k', s.ms * 0.4, 2.6, s.ms * 0.34, 90);
    crew.debris.draw(zigzag(spotAt(s, X, 0.06), s.w * 0.7, s.w * -0.8, 9), 'n', s.ms * 0.34, 2, s.ms * 0.4, 90);
    beat(crew, s, [0.36, 0.46, 0.56, 0.66], (_, p) => {
      crew.debris.burst('crumb', p(X, 0), 6, 3);
      crew.shake(1.2);
    });
  }),
  // Um pé de vento: ela vai, os óculos ficam.
  moinho: play([
    ana([...came, ['hurt', 0.36, X, FLOOR, -8, 0.9], ['hurt', 0.44, X - 0.04, FLOOR, -18, 0.88, 0.94], ['hurt', 0.56, X - 0.1, FLOOR - 0.04, -24, 0.88], ['hurt', 0.66, X - 0.3, -0.4, -160, 0.8], ['hurt', 0.78, X - 1.8, -1.2, -520, 0.6], ['hurt', 0.8, X - 2.4, -1.4, -560, 0.6, 0.6, GONE], ['hurt', 1, X - 2.4, -1.4, -560, 0.6, 0.6, GONE]]),
    foe([...enterFoe(0.56, 1), ['cast', 0.3, 0.56, 0, 0, 1], ...Array.from({ length: 9 }, (_, i) => ['cast', 0.36 + i * 0.045, 0.56, FLOOR, i % 2 === 0 ? 3 : -3, 1.04] as const), ...gloat(0.8, 1, 4, 0.56, 1)], true),
    thing(PROP.moinho, [[0, 0.56, -0.02, 0, 0.3, 0.3, GONE], [0.28, 0.56, 0, 0, 0.6, 0.6, GONE], [0.32, 0.56, 0, 0, 0.95], [0.74, 0.56, 0, 2_900, 1.05], [0.8, 0.56, 0, 3_000, 0.95, 0.95, GONE], [1, 0.56, 0, 3_000, 0.95, 0.95, GONE]]),
    thing(PIECES.glasses, [[0, X, 0, 0, 0.3, 0.3, GONE], [0.64, X, -0.2, 0, 0.36, 0.36, GONE], [0.65, X, -0.2, 0, 0.42], [0.76, X + 0.1, -0.6, 220, 0.42], [0.88, X, 0.44, 360, 0.42, 0.34], [0.92, X, 0.38, 356, 0.42], [1, X, 0.42, 360, 0.42]]),
  ], (crew, s) => {
    crew.debris.gust('gust', -1, 70, s.ms * 0.42, s.ms * 0.32);
    crew.debris.gust('leaf', -1, 26, s.ms * 0.4, s.ms * 0.34);
    crew.sway(1.6, s.ms * 0.4, s.ms * 0.36, 0.8);
  }),
  // Penhora a velhinha: gaiola de moedas, etiqueta e recibo.
  agiota: play([
    ana([...came, ...shiver(0.3, 0.46, 4), ['hurt', 0.56, X, FLOOR + 0.03, 0, 0.9, 0.8], ...shiver(0.64, 0.8, 4), ['hurt', 0.9, X, FLOOR, 0, 0.72], ['hurt', 1, X, FLOOR, 0, 0.72]]),
    thing(PIECES.safe, [[0, X, -3.4, 0, 1.2, 1.2, GONE], [0.68, X, -3.2, 0, 1.2], [0.82, X, 0.02, 0, 1.34, 1.06], [0.87, X, -0.06, 0, 1.14, 1.28], [0.93, X, 0, 0, 1.2], [1, X, 0, 0, 1.2]]),
    thing(PIECES.receipt, [[0, 0.3, -0.1, 0, 0.3, 0.1, GONE], [0.34, 0.24, -0.06, 0, 0.44, 0.1], [0.48, 0.2, 0.08, 3, 0.5, 1], [0.66, 0.2, 0.08, -3, 0.5, 1], [0.94, X + 0.1, 0.02, 6, 0.4], [1, X + 0.1, 0.02, 6, 0.4]]),
    foe([...enterFoe(0.64, 0.95), ['cast', 0.32, 0.6, FLOOR, -6, 0.95], ['cast', 0.6, 0.62, FLOOR, 0, 0.95], ...gloat(0.66, 1, 8, 0.64, 0.95)], true),
  ], (crew, s) => {
    crew.debris.stream('coin', spotAt(s, X, 0), spotAt(s, 0.64, 0.1), 34, 420, (s.ms * 0.4) / 34, s.ms * 0.3);
    beat(crew, s, [0.82], (_, p) => {
      crew.debris.dust(p(X, 0.5), s.w * 1.8, 34);
      crew.debris.burst('coin', p(X, 0.3), 24, 6);
      crew.shake(6);
    });
  }),
  // Passa por cima dela três vezes, porque está atrasado.
  apressado: play([
    ana([...came, ['hurt', 0.3, X, FLOOR, -4, 0.9], ['hurt', 0.36, X, FLOOR - 0.5, 200, 0.9], ['hurt', 0.46, X, FLOOR, 360, 1, 0.7], ['hurt', 0.56, X, FLOOR - 0.4, 160, 0.9], ['hurt', 0.66, X, FLOOR + 0.1, 360, 1.1, 0.5], ['hurt', 0.77, X, FLOOR + 0.34, 360, 1.5, 0.14], ['hurt', 1, X, FLOOR + 0.34, 360, 1.5, 0.14]]),
    foe([['cast', 0.16, 1.4, 0.16, 0, 0.95], ['cast', 0.28, 2.6, 0.16, 0, -0.95, 0.95], ['cast', 0.42, -2.8, 0.16, -10, -0.95, 0.95], ['cast', 0.46, -2.8, 0.16, 0, 0.95], ['cast', 0.6, 2.8, 0.16, 10, 0.95], ['cast', 0.65, 2.8, 0.16, 0, -0.95, 0.95], ['cast', 0.79, -2.8, 0.16, -10, -0.95, 0.95], ['cast', 0.81, 2.8, 0.16, 0, -0.95, 0.95], ['idle', 0.9, 0.6, 0.1, 14, -0.95, 0.95], ['idle', 0.94, 0.56, 0.14, 0, 0.95, 0.8], ['idle', 1, 0.56, 0.1, 0, 0.9]], true),
  ], (crew, s) => {
    for (const [i, dir] of [-1, 1, -1].entries()) crew.debris.gust('dash', dir, 18, s.ms * 0.12, s.ms * (0.28 + i * 0.185));
    beat(crew, s, [0.355, 0.535, 0.72], (i, p) => {
      crew.debris.burst('ink', p(X, 0.2), 16 + i * 6, 6);
      crew.debris.dust(p(X, 0.48), s.w * 1.4, 16);
      crew.shake(3 + i);
    });
  }),
  // Prende a Dona Ana do lado de dentro, e o vidro racha.
  espelho: play([
    thing(PROP.espelho, [[0, 0.18, -0.1, 0, 0.2, 0.2, GONE], [0.28, 0.18, -0.1, 0, 0.6], [0.36, 0.18, -0.1, 0, 1.2], [0.56, 0.18, -0.1, 0, 1.26], [0.62, 0.18, -0.1, 0, 1.2], [1, 0.18, -0.1, 0, 1.2, 1.2, { opacity: 1 }]]),
    ana([...came, ['hurt', 0.34, X, FLOOR, 0, 0.9], ['hurt', 0.48, 0, -0.2, 40, 0.6], ['hurt', 0.56, 0.18, -0.12, 0, 0.36], ['hurt', 0.62, 0.18, -0.12, 0, 0.44], ...Array.from({ length: 7 }, (_, i): HeroCue => [i % 2 === 0 ? 'hurt' : 'up', 0.66 + i * 0.05, 0.18, -0.12, i % 2 === 0 ? 4 : -4, 0.44]), ['hurt', 1, 0.18, -0.12, 0, 0.44]]),
    foe([...enterFoe(0.95, 0.8), ['cast', 0.34, 0.95, FLOOR, 0, 0.84], ['cast', 0.6, 0.95, FLOOR, 0, 0.84], ...gloat(0.66, 1, 7, 0.95, 0.8)], true),
  ], (crew, s) => {
    const face = spotAt(s, 0.18, -0.1);
    crew.debris.flock('shard', face, 30, 460, 12, s.ms * 0.2);
    for (let i = 0; i < 4; i++) crew.debris.ring(face, s.w * (0.8 - i * 0.14), i % 2 === 0 ? 'c' : 'w', s.ms * (0.4 + i * 0.05));
    [0.78, 0.86, 0.93].forEach((k, wave) => {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + wave * 0.6;
        crew.debris.draw([face, spotAt(s, 0.18 + Math.cos(a) * 0.2 - Math.sin(a) * 0.06, -0.1 + Math.sin(a) * 0.2), spotAt(s, 0.18 + Math.cos(a) * 0.44, -0.1 + Math.sin(a) * 0.44)], 'w', 90, 1.6, s.ms * k, 60);
      }
      crew.after(s.ms * k, () => {
        crew.debris.burst('shard', face, 12, 4);
        crew.shake(2.4);
      });
    });
  }),
  // Come a folha em volta dela até não ter mais chão.
  traca: play([
    thing(PIECES.page, [[0, X, 0.1, 0, 1.3, 1.3, GONE], [0.14, X, 0.1, 0, 1.3, 1.3, GONE], [0.22, X, 0.1, 0, 1.3, 1.3, clip(0, 0)], ...Array.from({ length: 6 }, (_, i): Mid => [0.36 + i * 0.075, X + (i % 2 === 0 ? 0.02 : -0.02), 0.1, i % 2 === 0 ? 2 : -2, 1.3 - i * 0.12, 1.3 - i * 0.09, clip(0, i * 9)]), [0.8, X, 0.1, 0, 0.5, 0.6, { ...clip(0, 80), opacity: 1 }], [0.82, X, 0.1, 0, 0.5, 0.6, GONE], [1, X, 0.1, 0, 0.5, 0.6, GONE]]),
    ana([...came, ...shiver(0.34, 0.76, 9), ['up', 0.8, X, FLOOR - 0.06, 0, 0.9], ['up', 0.84, X, FLOOR - 0.06, 0, 0.9], ['up', 0.94, X, 1.8, 0, 0.7], ['up', 1, X, 2.4, 0, 0.6, 0.6, GONE]]),
    foe([['idle', 0.14, 0.5, -0.4, 10, 0.7], ...Array.from({ length: 10 }, (_, i) => {
      const a = i * 1.26;
      return [i % 2 === 0 ? 'cast' : 'idle', 0.3 + i * 0.05, X + Math.cos(a) * 0.72, 0.1 + Math.sin(a) * 0.62, Math.cos(a) * -26, 0.7] as const;
    }), ...gloat(0.84, 1, 4, 0.5, 0.86)], true),
  ], (crew, s) => beat(crew, s, Array.from({ length: 9 }, (_, i) => 0.32 + i * 0.05), (i, p) => {
    const a = i * 1.26;
    crew.debris.burst('scrap', p(X + Math.cos(a) * 0.56, 0.1 + Math.sin(a) * 0.5), 9, 3.6);
    crew.shake(1.1);
  })),
  // Envelopa, sela e despacha a Dona Ana para bem longe.
  carteiro: play([
    ana([...came, ['hurt', 0.34, X, FLOOR, 0, 0.9], ['hurt', 0.44, X, FLOOR, 0, 0.8, 1], ['hurt', 0.52, X, 0.16, 0, 0.5, 0.4], ['hurt', 0.53, X, 0.16, 0, 0.5, 0.4, GONE], ['hurt', 1, X, 0.16, 0, 0.5, 0.4, GONE]]),
    thing(PROP.carteiro, [[0, 0.5, -0.4, 0, 0.3, 0.3, GONE], [0.3, 0.3, -0.6, 20, 0.6], [0.42, X, -0.7, 0, 1.1], [0.52, X, 0.1, 0, 1.24, 0.9], [0.6, X, 0.06, -4, 1.05], [0.68, X, 0.1, -4, 1.16, 0.9], [0.76, X, 0.06, -4, 1.05], [0.94, 2.2, -1.9, 340, 0.4], [1, 2.6, -2.2, 380, 0.3, 0.3, GONE]]),
    thing(PIECES.stamp, [[0, X, -2.6, 0, 0.8], [0.54, X, -1.8, 14, 0.8], [0.68, X, -0.2, 0, 0.9, 0.8], [0.72, X, -0.26, 0, 0.84], [0.82, X, -2.4, -14, 0.8], [1, X, -2.8, 0, 0.8]]),
    foe([...enterFoe(), ['cast', 0.3, 0.58, FLOOR, -8, 0.9], ['cast', 0.74, 0.62, FLOOR, 0, 0.9], ...gloat(0.8, 1, 5)], true),
  ], (crew, s) => {
    crew.debris.gust('letter', 1, 20, s.ms * 0.3, s.ms * 0.2);
    beat(crew, s, [0.52, 0.68], (i, p) => {
      crew.debris.ring(p(X, 0.08), s.w * 0.7, i === 0 ? 'w' : 'r');
      crew.debris.burst(i === 0 ? 'letter' : 'ink', p(X, 0.08), 16, 5);
      crew.shake(2.4 + i * 2);
    });
  }),
  // Nota zero, chapéu de burro e canto da sala.
  professora: play([
    ana([...came, ...shiver(0.34, 0.6, 5), ['hurt', 0.68, X, FLOOR + 0.05, 0, 0.98, 0.74], ['hurt', 0.74, X, FLOOR, 0, 0.9], ['hurt', 1, X, FLOOR, 0, 0.9]]),
    thing(PIECES.dunce, [[0, X, -3, 0, 0.5], [0.5, X, -2.4, 20, 0.5], [0.67, X, -0.36, 0, 0.6, 0.46], [0.73, X, -0.48, 0, 0.52, 0.6], [0.8, X, -0.42, -6, 0.55], [1, X, -0.42, -6, 0.55]]),
    thing(PROP.professora, [[0, 0.5, 0, 0, 0.3, 0.3, GONE], [0.26, 0.4, -0.2, 0, 0.6], ...Array.from({ length: 9 }, (_, i): Mid => [0.32 + i * 0.03, X + 0.28 + Math.cos(i * 0.785 - 1.57) * 0.6, -0.26 + Math.sin(i * 0.785 - 1.57) * 0.66, i % 2 === 0 ? 6 : -6, 0.6]), [0.66, 0.4, -0.3, 0, 0.5], [0.7, 0.5, 0, 0, 0.3, 0.3, GONE], [1, 0.5, 0, 0, 0.3, 0.3, GONE]]),
    foe([...enterFoe(0.66, 1), ['cast', 0.3, 0.6, FLOOR, -8, 1], ['cast', 0.6, 0.62, FLOOR, -4, 1.04], ...gloat(0.7, 1, 6, 0.66, 1)], true),
  ], (crew, s) => {
    crew.debris.draw(Array.from({ length: 25 }, (_, i) => spotAt(s, X + Math.cos(i * 0.262 - 1.57) * 0.56, 0.02 + Math.sin(i * 0.262 - 1.57) * 0.66)), 'r', s.ms * 0.26, 3.4, s.ms * 0.32, 110);
    beat(crew, s, [0.4, 0.5, 0.67], (i, p) => {
      crew.debris.burst('chalk', p(X, i === 2 ? -0.3 : 0), 14 + i * 8, 4);
      crew.shake(1.6 + i * 1.6);
    });
  }),
  // Escreve FIM: um ponto final maior do que ela, e apaga o que sobrou.
  autor: play([
    ana([...came, ['hurt', 0.34, X, FLOOR, 0, 0.9], ...Array.from({ length: 9 }, (_, i): HeroCue => ['hurt', 0.4 + i * 0.045, X + (i % 2 === 0 ? 0.014 : -0.014), FLOOR, i % 2 === 0 ? 2 : -2, 0.9, 0.9, clip(i * 11, 0)]), ['hurt', 0.8, X, FLOOR, 0, 0.9, 0.9, { ...clip(100, 0), opacity: 0 }], ['hurt', 1, X, FLOOR, 0, 0.9, 0.9, { ...clip(100, 0), opacity: 0 }]]),
    thing(PROP.autor, [[0, 0.5, -0.2, 0, 0.3, 0.3, GONE], [0.28, 0.2, -0.5, 0, 0.6], ...Array.from({ length: 9 }, (_, i): Mid => [0.4 + i * 0.045, X + (i % 2 === 0 ? -0.36 : 0.36), -0.34 + i * 0.105, i % 2 === 0 ? -14 : 14, 0.6]), [0.86, 0.4, 0.4, 0, 0.5], [0.9, 0.5, 0.2, 0, 0.3, 0.3, GONE], [1, 0.5, 0.2, 0, 0.3, 0.3, GONE]]),
    foe([...enterFoe(0.64, 1), ['cast', 0.32, 0.62, FLOOR, -6, 1.04], ['cast', 0.8, 0.64, FLOOR, 0, 1], ...gloat(0.84, 1, 4, 0.64, 1)], true),
  ], (crew, s) => {
    beat(crew, s, Array.from({ length: 9 }, (_, i) => 0.4 + i * 0.045), (i, p) => {
      crew.debris.burst('rubber', p(X + (i % 2 === 0 ? -0.3 : 0.3), -0.34 + i * 0.105), 8, 3.6);
      crew.shake(1);
    });
    beat(crew, s, [0.86], (_, p) => {
      crew.debris.burst('ink', p(X, 0.3), 30, 5);
      crew.debris.ring(p(X, 0.3), s.w * 0.6, 'k');
      crew.shake(5);
    });
    // O ponto final.
    for (let r = 1; r <= 4; r++) crew.debris.draw(Array.from({ length: 13 }, (_, i) => spotAt(s, X + Math.cos(i * 0.524) * r * 0.035, 0.3 + Math.sin(i * 0.524) * r * 0.035)), 'k', 40, 3, s.ms * 0.86, 120);
  }),
  ...WINS_2,
  ...WINS_3,
};

/** Borrão ganha rápido: pula em cima dela e a deixa azul. */
const blotWin = (size: number): Skit => play([
  ana([...came, ['hurt', 0.42, X, FLOOR, 0, 0.9], ['hurt', 0.52, X, FLOOR + 0.24, 0, 1.3, 0.4], ['hurt', 1, X, FLOOR + 0.24, 0, 1.3, 0.4]]),
  foe([['idle', 0.16, 0.5, 0, 0, size], ['idle', 0.24, 0.5, 0.1, 0, size * 1.2, size * 0.7], ['cast', 0.38, 0, -0.9, 0, size, size * 1.1], ['cast', 0.52, X, -0.06, 0, size * 1.2, size * 0.8], ['cast', 0.62, X, -0.2, 0, size], ['cast', 0.72, X, -0.12, 0, size * 1.1, size * 0.9], ['idle', 0.82, X, -0.2, 6, size], ['cast', 0.9, X, -0.12, -6, size * 1.1, size * 0.9], ['idle', 1, X, -0.16, 0, size]], true),
], (crew, s) => beat(crew, s, [0.52, 0.72, 0.9], (i, p) => {
  crew.debris.burst('ink', p(X, 0.3), 26 - i * 8, 6 - i);
  crew.shake(3.4 - i);
}));
const [MINION_WIN, ELITE_WIN] = [blotWin(0.9), blotWin(1.4)];
export const winOf = (enemy: EnemyId, rank: FoeRank): Skit => (rank === 'minion' ? MINION_WIN : rank === 'elite' ? ELITE_WIN : WINS[enemy]);

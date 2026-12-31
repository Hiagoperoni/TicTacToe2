/**
 * Como cada chefe perde (SPEC-030 §2.5): a Dona Ana entra em cena e acaba com ele usando o ponto
 * fraco dele. `fall` é o número; `end`, o que sobra e a comemoração dela.
 */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { boom, clip, type Death } from './death-kit';
import { RIVAL_DEATHS } from './deaths-2';
import { HOUSE_DEATHS } from './deaths-3';
import { LAST_DEATHS } from './deaths-4';
import { ROOKIE_DEATHS } from './deaths-5';
import { REMADE_DEATHS } from './deaths-6';
import { BIG_BLOT_DEATH, BLOT_DEATH } from './deaths-blots';
import { FLOOR, GONE, ana, arrive, beat, foe, party, play, thing, work } from './finale-kit';
import { PIECES } from './set-pieces';
import { band, part, spotAt, type Mid } from './skit';

/** O toco: a borracha e a ponta, sem o meio. */
const stub = (rows: readonly string[]): readonly string[] => rows.map((_, y) => (y < 6 ? '.'.repeat(24) : y < 18 ? rows[y - 6]! : rows[y]!));

export const DEATHS: Readonly<Record<EnemyId, Death>> = {
  // Ela o enfia no apontador de mesa e roda a manivela até sobrar o toco, que se rende.
  aprendiz: {
    fall: play([
      thing((s) => part(s, s.poses.hit), () => {
        const down = Array.from({ length: 10 }, (_, i): Mid => {
          const k = i / 9;
          return [0.36 + k * 0.54, 0.22 + (i % 2 === 0 ? 0.012 : -0.012), -0.46 + k * 0.5, i % 2 === 0 ? 2 : -2, 0.9, 0.9, clip(0, k * 56)];
        });
        return [[0.12, 0.2, 0, 0, 1, 1, clip(0, 0)], [0.24, 0.22, -0.8, 0, 0.9, 0.98, clip(0, 0)], [0.31, 0.22, -0.46, 0, 0.96, 0.84, clip(0, 0)], ...down, [1, 0.22, 0.04, 0, 0.9, 0.9, clip(0, 56)]];
      }, true),
      thing(PIECES.sharpener, [[0, 0.24, 1.6, 0, 0.9], [0.14, 0.24, 1.2, 0, 0.9], [0.26, 0.24, 0.2, 0, 0.9], [0.31, 0.24, 0.26, 0, 1, 0.8], ...Array.from({ length: 12 }, (_, i): Mid => [0.36 + i * 0.05, 0.24, 0.22, i % 2 === 0 ? 2.5 : -2.5, 0.9]), [1, 0.24, 0.22, 0, 0.96, 0.84]]),
      ana([...arrive('ready', -0.5), ...work('ready', 'strike', 0.34, 0.92, 13, -0.46), ['up', 1, -0.5, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.31], () => crew.shake(3));
      beat(crew, s, Array.from({ length: 13 }, (_, i) => 0.36 + i * 0.044), (i, p) => {
        crew.debris.burst(i % 3 === 0 ? 'crumb' : 'scrap', p(0.36, 0.14), 6, 4.4);
        if (i % 3 === 0) crew.shake(1.4);
      });
    }),
    end: play([
      thing(PIECES.sharpener, [[0, 0.24, 0.22, 0, 1, 0.8], [0.1, 0.24, 0.22, 0, 0.9], [1, 0.24, 0.22, 0, 0.9]]),
      thing((s) => part(s, stub(s.poses.hit)), [[0, 0.22, 0, 0, 0.7], [0.18, 0.4, -0.8, 200, 0.7], [0.34, 0.62, 0.18, 360, 0.76, 0.6], [0.44, 0.62, 0.08, 354, 0.7], [0.54, 0.62, 0.14, 360, 0.7], [1, 0.62, 0.14, 360, 0.7]]),
      thing(PIECES.flag, [[0, 0.8, 0.2, 0, 0.3, 0.3, GONE], [0.5, 0.8, 0.2, 0, 0.3, 0.3, GONE], [0.58, 0.82, 0, 18, 0.55], [0.68, 0.82, 0, -16, 0.5], [0.78, 0.82, 0, 18, 0.5], [0.88, 0.82, 0, -16, 0.5], [1, 0.82, 0, 10, 0.5]]),
      ana(party(0.1, -0.5), false),
    ], (crew, s) => {
      boom(crew, { ...s, at: spotAt(s, 0.24, 0) }, 'scrap', 34, 'g');
      beat(crew, s, [0.34], (_, p) => crew.debris.dust(p(0.62, 0.42), s.w, 14));
    }),
  },
  // Ela cobra: a notinha do fiado desenrola até o chão e o cofre dele cai na cabeça.
  agiota: {
    fall: play([
      foe([['idle', 0.12, 0.34, 0, 0, 1], ['idle', 0.36, 0.34, 0, 0, 1], ['hit', 0.42, 0.38, -0.06, 8, 0.96, 1.08], ...Array.from({ length: 9 }, (_, i) => ['hit', 0.48 + i * 0.038, 0.38 + (i % 2 === 0 ? 0.014 : -0.014), 0, i % 2 === 0 ? 3 : -3, 1] as const), ['hit', 0.84, 0.36, 0, 0, 0.94, 1.1], ['hit', 0.88, 0.36, 0.34, 0, 1.4, 0.3], ['hit', 1, 0.36, 0.36, 0, 1.44, 0.24]], true),
      thing(PIECES.receipt, [[0, -0.2, -0.2, 0, 0.4, 0.05, GONE], [0.26, -0.24, -0.3, 0, 0.5, 0.08], [0.4, -0.18, 0, 2, 0.62, 0.9], [0.5, -0.18, 0.1, -2, 0.62, 1.3], [0.6, -0.18, 0.12, 2, 0.62, 1.36], [0.84, -0.18, 0.12, 0, 0.62, 1.36], [0.9, -0.3, 0.1, -14, 0.62, 1.2], [1, -0.4, 0.8, -40, 0.62, 1, GONE]]),
      thing(PIECES.safe, [[0, 0.36, -3.4, 0, 1.1], [0.72, 0.36, -3.4, 0, 1.1], [0.88, 0.36, -0.02, 3, 1.2, 1], [0.93, 0.36, -0.1, -2, 1.08, 1.14], [1, 0.36, -0.02, 0, 1.1]]),
      ana([...arrive('ready'), ['strike', 0.3, -0.58, FLOOR, 4, 0.85], ['strike', 0.56, -0.58, FLOOR, 0, 0.85], ['smug', 0.62, -0.62, FLOOR, 0, 0.85], ['up', 0.72, -0.62, FLOOR, 0, 0.85], ['up', 0.86, -0.62, FLOOR, 0, 0.85], ['cheer', 0.9, -0.62, FLOOR - 0.1, 0, 0.85], ['cheer', 1, -0.62, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.5, 0.58, 0.66, 0.74], (_, p) => crew.debris.burst('coin', p(0.38, 0.3), 5, 3));
      crew.debris.draw([spotAt(s, 0.36, -1.2), spotAt(s, 0.36, -0.2)], 'k', s.ms * 0.1, 3, s.ms * 0.74, 6);
      beat(crew, s, [0.88], (_, p) => {
        crew.debris.burst('coin', p(0.36, 0.3), 44, 7);
        crew.debris.dust(p(0.36, 0.46), s.w * 2, 40);
        crew.debris.ring(p(0.36, 0.3), s.w, 'g');
        crew.shake(7);
      });
    }),
    end: play([
      thing(PIECES.safe, [[0, 0.36, -0.02, 0, 1.1], [0.16, 0.36, -0.02, 5, 1.1], [0.24, 0.36, -0.02, -5, 1.1], [0.32, 0.36, -0.02, 0, 1.2, 1], [0.4, 0.36, -0.02, 0, 1.1], [1, 0.36, -0.02, 0, 1.1]]),
      thing((s) => part(s, band(s.poses.hit, 0, 7)), [[0, 0.36, -0.1, 0, 0.8], [0.2, 0.2, -1.2, 200, 0.8], [0.36, 0.5, -1, 330, 0.8], [0.54, 0.28, -0.6, 372, 0.8], [0.7, 0.36, -0.24, 360, 0.9, 0.7], [0.78, 0.36, -0.28, 360, 0.8], [1, 0.36, -0.28, 360, 0.8]]),
      ana(party(), false),
    ], (crew, s) => {
      crew.debris.rain('coin', 90, s.ms * 0.7, 60);
      beat(crew, s, [0.32], (_, p) => {
        crew.debris.burst('coin', p(0.36, -0.2), 40, 8);
        crew.shake(3);
      });
    }),
  },
  ...REMADE_DEATHS,
  ...RIVAL_DEATHS,
  ...HOUSE_DEATHS,
  ...LAST_DEATHS,
  ...ROOKIE_DEATHS,
};

export const deathOf = (enemy: EnemyId, rank: FoeRank): Death => (rank === 'minion' ? BLOT_DEATH : rank === 'elite' ? BIG_BLOT_DEATH : DEATHS[enemy]);

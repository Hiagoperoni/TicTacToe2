/**
 * Como cada chefe perde (SPEC-030 §2.5): a Dona Ana entra em cena e acaba com ele usando o ponto
 * fraco dele. `fall` é o número; `end`, o que sobra e a comemoração dela.
 */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { at, boom, clip, type Death } from './death-kit';
import { RIVAL_DEATHS } from './deaths-2';
import { HOUSE_DEATHS } from './deaths-3';
import { LAST_DEATHS } from './deaths-4';
import { ROOKIE_DEATHS } from './deaths-5';
import { REMADE_DEATHS } from './deaths-6';
import { FLOOR, GONE, ana, arrive, beat, foe, party, play, thing, work } from './finale-kit';
import { PROP } from './props';
import { PIECES } from './set-pieces';
import { band, part, slice, spotAt, type Mid } from './skit';
import { TOOLS } from './tools';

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
  // Joga um novelo nas pás: a lã enrola, a engrenagem trava, e o moinho vira tricô.
  moinho: {
    fall: play([
      foe([['cast', 0.12, 0.28, 0, 0, 1], ['cast', 0.44, 0.28, 0, 0, 1], ...Array.from({ length: 10 }, (_, i) => ['cast', 0.5 + i * 0.04, 0.28 + (i % 2 === 0 ? 0.02 : -0.02), 0, i % 2 === 0 ? 3 + i * 0.5 : -3 - i * 0.5, 1] as const), ['hit', 0.92, 0.28, 0.03, 0, 1.16, 0.84], ['hit', 1, 0.28, 0, -6, 1.02]], true),
      thing(PROP.moinho, [[0, 0.28, -0.12, 0, 0.3, 0.3, GONE], [0.12, 0.28, -0.12, 0, 0.92], [0.4, 0.28, -0.12, 1_100, 1.02], [0.6, 0.28, -0.12, 1_600, 0.98], [0.76, 0.28, -0.12, 1_690, 0.94], [0.8, 0.28, -0.12, 1_660, 0.94], [0.84, 0.28, -0.12, 1_690, 0.94], [0.88, 0.28, -0.12, 1_660, 0.94], [0.92, 0.28, -0.12, 1_690, 1.1], [1, 0.5, -1.7, 2_600, 1]]),
      thing(TOOLS.yarn, [[0, -0.4, 0, 0, 0.3, 0.3, GONE], [0.24, -0.42, -0.1, 0, 0.45], [0.32, -0.1, -0.5, 300, 0.5], [0.4, 0.28, -0.12, 620, 0.5], [0.48, 0.28, -0.12, 1_100, 0.4], [0.9, 0.28, -0.12, 2_600, 0.85], [1, 0.28, -0.1, 2_700, 1.02]]),
      ana([...arrive('ready'), ['ready', 0.24, -0.62, FLOOR, -10, 0.85], ['strike', 0.29, -0.56, FLOOR, 12, 0.9], ['smug', 0.42, -0.62, FLOOR, 0, 0.85], ['smug', 0.86, -0.62, FLOOR, 0, 0.85], ['up', 0.92, -0.62, FLOOR - 0.05, 0, 0.85], ['up', 1, -0.62, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      const hub = spotAt(s, 0.28, -0.12);
      crew.debris.gust('gust', 1, 26, s.ms * 0.3, s.ms * 0.12);
      crew.debris.draw(Array.from({ length: 60 }, (_, i) => ({ x: hub.x + Math.cos(i * 0.7) * s.w * (0.1 + i * 0.006), y: hub.y + Math.sin(i * 0.7) * s.w * (0.1 + i * 0.006) })), 'p', s.ms * 0.46, 1.6, s.ms * 0.42, 14);
      beat(crew, s, [0.76, 0.8, 0.84, 0.88], (i) => {
        crew.debris.burst('spark', hub, 8 + i * 4, 4);
        crew.shake(1 + i * 0.5);
      });
      beat(crew, s, [0.92], () => {
        crew.debris.burst('blade', hub, 26, 7);
        crew.debris.ring(hub, s.w * 0.8, 'p');
        crew.shake(5);
      });
    }),
    end: play([
      thing(TOOLS.yarn, [[0, 0.28, -0.1, 0, 1.02], [0.1, 0.28, 0, 0, 1.2, 0.9], [0.22, 0.28, -0.1, 0, 1.1, 1.24], [0.36, 0.28, 0.06, 0, 1.24, 1.08], [0.46, 0.28, 0.02, 0, 1.15], [1, 0.28, 0.02, 0, 1.15]]),
      ...[-1, 1].map((side) => thing(TOOLS.needle, [[0, 0.28 + side * 0.4, -2, side * 50, 0.8], [0.4 + side * 0.05, 0.28 + side * 0.12, -0.62, side * 24 + (side > 0 ? 40 : 0), 0.8], [0.52 + side * 0.05, 0.28 + side * 0.1, -0.42, side * 24 + (side > 0 ? 40 : 0), 0.8], [1, 0.28 + side * 0.1, -0.42, side * 24 + (side > 0 ? 40 : 0), 0.8]])),
      ana(party(), false),
    ], (crew, s, sprite) => {
      crew.debris.breakup(band(sprite.poses.hit, 12), spotAt(s, 0.28, 0), s.w, 'melt');
      boom(crew, { ...s, at: spotAt(s, 0.28, 0) }, 'leaf', 30, 'p');
      beat(crew, s, [0.4, 0.5], (_, p) => crew.debris.burst('spark', p(0.28, -0.3), 10, 4));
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

/** Lacaio: uma chinelada e vira poça. */
const BLOT_DEATH: Death = {
  fall: play([
    foe([['idle', 0.2, 0.1, 0, 0, 1], ['idle', 0.5, 0.1, 0, 0, 0.92, 1.12], ['hit', 0.58, 0.1, 0.3, 0, 1.5, 0.4], ['hit', 0.7, 0.1, 0.22, 0, 1.3, 0.6], ['hit', 1, 0.1, 0.36, 0, 1.7, 0.24]], true),
    thing(TOOLS.slipper, [[0, 0.1, -2.6, 30, 1], [0.34, 0.1, -1.4, 30, 1], [0.58, 0.1, 0.02, 0, 1.1, 0.9], [0.8, 0.1, -0.04, -4, 1], [1, 0.5, -1.4, -80, 0.8]]),
  ], (crew, s) => at(crew, s, [0.58], () => {
    crew.debris.burst('ink', spotAt(s, 0.1, 0.3), 24, 5);
    crew.shake(3);
  })),
  end: play([], (crew, s, sprite) => {
    crew.debris.breakup(sprite.poses.hit, spotAt(s, 0.1, 0.36), s.w, 'melt');
    crew.debris.burst('ink', spotAt(s, 0.1, 0.36), 26, 5);
  }),
};
/** O Grande Borrão se parte em dois, e ela resolve cada metade com o rolo de macarrão. */
const ELITE_DEATH: Death = {
  fall: play([
    ...[-1, 1].map((side) => thing((s) => part(s, side < 0 ? slice(s.poses.hit, 0, 12) : slice(s.poses.hit, 12, 24)), [[0.12, 0.2, 0, 0, 1], [0.26, 0.2, 0, 0, 1.24], [0.32, 0.2, 0, 0, 1.06], [0.4, 0.2, 0, 0, 1.4], [0.5, 0.2 + side * 0.4, -0.3, side * 26], [0.58, 0.2 + side * 0.42, 0.06, 0, 1.1, 0.9], [side < 0 ? 0.68 : 0.82, 0.2 + side * 0.42, 0, 0, 0.94, 1.06], [side < 0 ? 0.72 : 0.86, 0.2 + side * 0.42, 0.34, 0, 1.4, 0.24], [1, 0.2 + side * 0.42, 0.36, 0, 1.4, 0.2]], true)),
    thing(TOOLS.pin, [[0, -0.4, 0, 0, 0.3, 0.3, GONE], [0.56, -0.4, -0.7, -30, 0.7], [0.66, -0.22, -0.8, -20, 1], [0.72, -0.22, 0.16, 0, 1.1, 0.9], [0.79, 0.2, -0.9, 20, 1], [0.86, 0.62, 0.16, 0, 1.1, 0.9], [1, 0.5, -0.3, 60, 0.9]]),
    ana([...arrive('stand', -0.72), ['hurt', 0.42, -0.74, FLOOR, -6, 0.85], ['ready', 0.56, -0.72, FLOOR, 0, 0.85], ['strike', 0.72, -0.66, FLOOR, 6, 0.85], ['ready', 0.78, -0.7, FLOOR, 0, 0.85], ['strike', 0.86, -0.64, FLOOR, 8, 0.85], ['cheer', 1, -0.7, FLOOR, 0, 0.85]]),
  ], (crew, s) => {
    beat(crew, s, [0.26, 0.4, 0.5], (i, p) => {
      crew.debris.burst('ink', p(0.2, 0), 10 + i * 12, 3 + i);
      crew.shake(1 + i * 1.2);
    });
    beat(crew, s, [0.72, 0.86], (i, p) => {
      crew.debris.burst('ink', p(i === 0 ? -0.22 : 0.62, 0.3), 26, 6);
      crew.debris.ring(p(i === 0 ? -0.22 : 0.62, 0.3), s.w * 0.6, 'p');
      crew.shake(4);
    });
  }),
  end: play([ana(party(0.1, -0.72), false)], (crew, s, sprite) => {
    for (const [i, side] of [-1, 1].entries()) crew.debris.breakup(slice(sprite.poses.hit, i * 12, i * 12 + 12), spotAt(s, 0.2 + side * 0.42, 0.34), s.w, 'melt');
    crew.debris.burst('ink', spotAt(s, 0.2, 0.3), 30, 6);
    crew.shake(3);
  }),
};
export const deathOf = (enemy: EnemyId, rank: FoeRank): Death => (rank === 'minion' ? BLOT_DEATH : rank === 'elite' ? ELITE_DEATH : DEATHS[enemy]);

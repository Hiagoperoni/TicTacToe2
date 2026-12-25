/** A derrota de cada inimigo (SPEC-029 §2.2). */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { at, boom, clip, fall, type Death } from './death-kit';
import { RIVAL_DEATHS } from './deaths-2';
import { PROP } from './props';
import { band, part, slice, spotAt, track, type Mid } from './skit';

/** O lápis é apontado até o toco: a madeira some de baixo para cima e a ponta sobe junto. */
const STUB = 12;
const shaved = (k: number): number => (18 - STUB) * k;

export const DEATHS: Readonly<Record<EnemyId, Death>> = {
  aprendiz: {
    fall: {
      parts: (sprite) => [part(sprite, band(sprite.poses.hit, 0, 18)), part(sprite, band(sprite.poses.hit, 18))],
      frames: (s) => {
        const ks = Array.from({ length: 13 }, (_, i) => i / 12);
        const x = (i: number): number => (i === 12 ? 0 : i % 2 === 0 ? 0.03 : -0.03);
        const when = (k: number): number => 0.24 + k * 0.62;
        return [
          fall(s, [[0.2, 0, 0, 0, 1, 1, clip(0, 0)], ...ks.map((k, i): Mid => [when(k), x(i), shaved(k) / 48, 0, 1, 1, clip(0, (100 * (6 + shaved(k))) / 24)]), [1, 0, shaved(1) / 48, 0, 1, 1, clip(0, 50)]]),
          fall(s, [[0.2, 0, 0], ...ks.map((k, i): Mid => [when(k), x(i), -shaved(k) / 48]), [1, 0, -shaved(1) / 48]]),
        ];
      },
      show: (crew, s) => at(crew, s, Array.from({ length: 11 }, (_, i) => 0.25 + i * 0.056), (i) => {
        crew.debris.burst(i % 3 === 0 ? 'crumb' : 'scrap', spotAt(s, i % 2 === 0 ? 0.16 : -0.16, 0.24 - i * 0.01), 7, 4.2);
        if (i % 2 === 0) crew.shake(1.3);
      }),
    },
    end: {
      parts: (sprite) => [part(sprite, sprite.poses.hit.map((_, y) => (y < 6 ? '.'.repeat(24) : y < 18 ? sprite.poses.hit[y - 6]! : sprite.poses.hit[y]!)))],
      frames: (s) => [track(s, [[0, 0, 0], [0.14, 0, -0.2, 40], [0.32, 0.12, 0.2, 90], [0.42, 0.15, 0.12, 100], [0.52, 0.18, 0.2, 90], [1, 0.18, 0.2, 90]])],
      show: (crew, s) => boom(crew, s, 'scrap', 34, 'g'),
    },
  },
  // As pás disparam, arrancam-se do eixo e somem no céu; a torre desmorona sem elas.
  moinho: {
    fall: {
      parts: (sprite) => [part(sprite, sprite.poses.cast), PROP.moinho],
      frames: (s) => {
        const shake = Array.from({ length: 8 }, (_, i): Mid => [0.24 + i * 0.065, (i % 2 === 0 ? 1 : -1) * 0.006 * (i + 1), 0, (i % 2 === 0 ? 1 : -1) * (i + 1)]);
        return [
          fall(s, [...shake, [0.78, 0, 0.04, 0, 1.1, 0.88], [0.86, 0, 0, 14], [1, 0.04, 0.01, 24]]),
          fall(s, [[0.17, 0, -0.12, 0, 0.92], [0.4, 0, -0.12, 360, 0.95], [0.6, 0, -0.12, 1_300, 1.05], [0.74, 0, -0.14, 2_500, 1.2], [0.86, 0.5, -0.9, 3_200, 1], [1, 1.3, -2.4, 4_000, 0.7]]),
        ];
      },
      show: (crew, s) => {
        crew.debris.gust('gust', 1, 40, s.ms * 0.45, s.ms * 0.3);
        crew.debris.gust('leaf', 1, 18, s.ms * 0.45, s.ms * 0.35);
        crew.sway(1, s.ms * 0.55, s.ms * 0.3);
        at(crew, s, [0.4, 0.55, 0.66], (i) => crew.shake(1 + i));
        at(crew, s, [0.76], () => {
          crew.debris.burst('blade', spotAt(s, 0, -0.12), 16, 6);
          crew.debris.ring(spotAt(s, 0, -0.12), s.w * 0.7, 'r');
          crew.shake(4);
        });
      },
    },
    end: {
      parts: () => [PROP.moinho],
      frames: (s) => [track(s, [[0, 0.1, -2, 0, 0.9], [0.42, 0.1, 0.1, 500, 0.9], [0.5, 0.1, 0.02, 540, 0.9], [0.58, 0.1, 0.12, 555, 0.9], [1, 0.1, 0.12, 555, 0.9]])],
      show: (crew, s, sprite) => {
        crew.debris.breakup(band(sprite.poses.cast, 4), s.at, s.w, 'melt');
        crew.debris.dust(spotAt(s, 0, 0.4), s.w * 2, 40);
        crew.shake(3);
        at(crew, s, [0.42], () => {
          crew.debris.dust(spotAt(s, 0.1, 0.4), s.w * 1.4, 26);
          crew.shake(4.5);
        });
      },
    },
  },
  // Tenta segurar todo o ouro, incha e estoura; só a cartola fica.
  agiota: {
    fall: {
      parts: (sprite) => [part(sprite, band(sprite.poses.hit, 7)), part(sprite, band(sprite.poses.hit, 0, 7))],
      frames: (s) => {
        const pump = Array.from({ length: 6 }, (_, i) => ({ k: 0.26 + i * 0.12, size: 1 + (i + 1) * 0.09 }));
        const body = pump.flatMap(({ k, size }, i): Mid[] => [[k, 0, 0, i % 2 === 0 ? 3 : -3, size * 1.12, size * 0.98], [k + 0.05, 0, 0, 0, size]]);
        return [fall(s, [...body, [1, 0, 0, 0, 1.66, 1.6]]), fall(s, [...pump.map(({ k, size }, i): Mid => [k + 0.02, 0, -(size - 1) * 0.42 - 0.03 * (i % 2), i % 2 === 0 ? 7 : -7]), [1, 0, -0.36]])];
      },
      show: (crew, s) => {
        crew.debris.flock('coin', s.at, 44, 620, (s.ms * 0.5) / 44, s.ms * 0.16);
        at(crew, s, [0.26, 0.38, 0.5, 0.62, 0.74, 0.86], (i) => crew.shake(0.8 + i * 0.4));
      },
    },
    end: {
      parts: (sprite) => [part(sprite, band(sprite.poses.hit, 0, 7))],
      frames: (s) => [track(s, [[0, 0, -0.36, 0], [0.24, 0.1, -1.1, 160], [0.42, -0.12, -0.66, 330], [0.58, 0.1, -0.24, 372], [0.74, 0, 0.42, 360, 1.1, 0.9], [0.82, 0, 0.42, 360], [1, 0, 0.42, 360]])],
      show: (crew, s, sprite) => {
        crew.debris.breakup(band(sprite.poses.hit, 7), s.at, s.w * 1.6, 'burst');
        boom(crew, s, 'coin', 60, 'g');
        crew.debris.rain('coin', 60, s.ms * 0.5, 160);
      },
    },
  },
  // Fura como balão: dispara pela tela, murchando, até sobrar um pingo.
  apressado: {
    fall: {
      parts: (sprite) => [part(sprite, sprite.poses.hit)],
      frames: (s) => {
        const reach = { x: Math.min(1.5, (s.room.w / 2 / s.w) * 0.8), y: Math.min(0.8, (s.room.h / 2 / s.w) * 0.7) };
        const loop: readonly (readonly [number, number])[] = [[0.7, -0.8], [-0.9, -0.5], [-0.6, 0.8], [1, 0.5], [0.4, -0.9], [-0.8, 0.1], [0.3, 0.6]];
        return [fall(s, [[0.24, 0, 0, 0, 1.3, 1.24], [0.29, 0, 0, 0, 1.3, 1.24], ...loop.map(([x, y], i): Mid => [0.38 + i * 0.075, x * reach.x, y * reach.y, (i % 2 === 0 ? 1 : -1) * (40 + i * 60), 1.05 - i * 0.1]), [0.92, 0, 0, 0, 0.3], [1, 0, 0.06, 0, 0.34, 0.26]])];
      },
      show: (crew, s) => {
        for (let i = 0; i < 6; i++) crew.debris.gust('dash', i % 2 === 0 ? 1 : -1, 9, 100, s.ms * (0.32 + i * 0.085));
        at(crew, s, [0.3, 0.45, 0.6, 0.75], () => crew.shake(1.6));
        at(crew, s, [0.3], () => crew.debris.burst('dash', s.at, 8, 3));
      },
    },
    end: {
      parts: () => [],
      frames: () => [],
      show: (crew, s, sprite) => {
        crew.debris.breakup(sprite.poses.hit, spotAt(s, 0, 0.06), s.w * 0.4, 'burst');
        crew.debris.burst('ink', s.at, 26, 4.5);
        crew.debris.ring(s.at, s.w * 0.45, 'n');
        crew.shake(1.6);
      },
    },
  },
  // Trinca em três avisos e desaba; o cabo tomba por último.
  espelho: {
    fall: {
      parts: (sprite) => [part(sprite, sprite.poses.hit)],
      frames: (s) => {
        const crack = (k: number, i: number): Mid[] => [[k, (i % 2 === 0 ? 1 : -1) * 0.03 * (i + 1), 0, (i % 2 === 0 ? 3 : -3) * (i + 1), 1.04, 1.04, { filter: 'brightness(2.4)' }], [k + 0.06, 0, 0, 0, 1, 1, { filter: 'none' }]];
        return [fall(s, [[0.26, 0, 0, 0, 1, 1, { filter: 'none' }], ...[0.3, 0.5, 0.7].flatMap(crack), [0.88, 0, 0, 0, 1, 1, { filter: 'none' }], [1, 0, 0, 0, 1.06, 1.06, { filter: 'brightness(2.6)' }]])];
      },
      show: (crew, s) => {
        const center = spotAt(s, 0, -0.14);
        [0.3, 0.5, 0.7].forEach((k, wave) => {
          for (let i = 0; i < 4; i++) {
            const a = i * 1.57 + wave * 0.55;
            const [cos, sin, r] = [Math.cos(a), Math.sin(a), 0.24 + wave * 0.08];
            crew.debris.draw([center, spotAt(s, cos * r * 0.5 - sin * 0.05, -0.14 + sin * r * 0.5 + cos * 0.05), spotAt(s, cos * r, -0.14 + sin * r)], i % 2 === 0 ? 'k' : 'w', 110, 1.3, s.ms * k, (s.ms * (1 - k)) / 17);
          }
          crew.after(s.ms * k, () => {
            crew.debris.burst('shard', center, 8 + wave * 6, 3.5 + wave);
            crew.shake(1.6 + wave);
          });
        });
      },
    },
    end: {
      parts: (sprite) => [part(sprite, band(sprite.poses.hit, 18))],
      frames: (s) => [track(s, [[0, 0, 0], [0.3, 0, 0, 0], [0.4, 0, 0.02, -7], [0.5, 0, 0.02, 8], [0.72, 0.28, 0.12, 90], [0.8, 0.26, 0.1, 82], [0.88, 0.28, 0.12, 90], [1, 0.28, 0.12, 90]])],
      show: (crew, s, sprite) => {
        crew.debris.breakup(band(sprite.poses.hit, 0, 18), s.at, s.w, 'shatter');
        boom(crew, s, 'shard', 56, 'c');
        crew.debris.rain('shard', 30, s.ms * 0.3, 120);
      },
    },
  },
  ...RIVAL_DEATHS,
};

/** O lacaio vira poça. */
const BLOT_DEATH: Death = {
  fall: { parts: (sprite) => [part(sprite, sprite.poses.hit)], frames: (s) => [fall(s, [[0.34, 0, 0, 0, 0.9, 1.14], [0.5, 0, 0.1, 0, 1.2, 0.76], [0.64, 0, 0, 0, 0.92, 1.1], [1, 0, 0.3, 0, 1.7, 0.36]])], show: (crew, s) => at(crew, s, [0.5, 0.8], () => crew.debris.burst('ink', spotAt(s, 0, 0.3), 12, 3.6)) },
  end: {
    parts: () => [],
    frames: () => [],
    show: (crew, s, sprite) => {
      crew.debris.breakup(sprite.poses.hit, spotAt(s, 0, 0.3), s.w * 0.9, 'melt');
      crew.debris.burst('ink', spotAt(s, 0, 0.3), 26, 5);
      crew.shake(2);
    },
  },
};
/** O Grande Borrão incha, parte ao meio, e cada metade derrete para um lado. */
const ELITE_DEATH: Death = {
  fall: {
    parts: (sprite) => [part(sprite, slice(sprite.poses.hit, 0, 12)), part(sprite, slice(sprite.poses.hit, 12, 24))],
    frames: (s) => [-1, 1].map((side) => fall(s, [[0.28, 0, 0, 0, 1.12], [0.34, 0, 0, 0, 1], [0.42, 0, 0, 0, 1.26], [0.48, 0, 0, 0, 1.1], [0.56, 0, 0, 0, 1.4], [0.68, side * 0.42, -0.24, side * 26], [0.78, side * 0.5, 0.08, side * 8, 1.1, 0.9], [0.86, side * 0.5, 0, 0, 0.94, 1.06], [1, side * 0.5, 0.1, 0, 1.2, 0.74]])),
    show: (crew, s) => {
      at(crew, s, [0.28, 0.42, 0.56], (i) => {
        crew.debris.burst('ink', s.at, 8 + i * 12, 3 + i);
        crew.shake(1 + i * 1.4);
      });
      at(crew, s, [0.57], () => crew.debris.ring(s.at, s.w * 0.9, 'p'));
    },
  },
  end: {
    parts: () => [],
    frames: () => [],
    show: (crew, s, sprite) => {
      for (const [i, side] of [-1, 1].entries()) {
        crew.debris.breakup(slice(sprite.poses.hit, i * 12, i * 12 + 12), spotAt(s, side * 0.5, 0.1), s.w, 'melt');
        crew.debris.burst('ink', spotAt(s, side * 0.5, 0.2), 24, 5, i * 120);
      }
      crew.shake(3.4);
    },
  },
};
export const deathOf = (enemy: EnemyId, rank: FoeRank): Death => (rank === 'minion' ? BLOT_DEATH : rank === 'elite' ? ELITE_DEATH : DEATHS[enemy]);

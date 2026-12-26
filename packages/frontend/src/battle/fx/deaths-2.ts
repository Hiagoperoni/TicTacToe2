/** Derrotas da Traça, do Carteiro, da Professora e do Autor (SPEC-030 §2.5). */

import type { EnemyId } from '@ttt/shared/contracts';
import { boom, clip, type Death } from './death-kit';
import { DARK, FLOOR, GONE, ana, arrive, beat, foe, party, play, thing, work, type FoeCue } from './finale-kit';
import { PROP } from './props';
import { PIECES } from './set-pieces';
import { zigzag } from './shows';
import { band, bitten, part, slice, spotAt, type Mid, type Rows } from './skit';


const BITES = [[21, 13, 6], [2, 15, 6], [21, 20, 5]] as const;
const core = (rows: Rows): Rows => bitten(rows, [...BITES, [2, 9, 4.5]]);

export const RIVAL_DEATHS: Readonly<Record<Extract<EnemyId, 'traca' | 'carteiro' | 'professora' | 'autor'>, Death>> = {
  // Ela acende o abajur. Traça nenhuma resiste a uma luz acesa.
  traca: {
    fall: play([
      thing(PIECES.lamp, [[0, 0.3, -2.4, 0, 1], [0.16, 0.3, -2.2, 0, 1], [0.28, 0.3, -0.62, 6, 1], [0.34, 0.3, -0.7, -4, 1], [0.4, 0.3, -0.66, 0, 1], [0.7, 0.3, -0.66, 3, 1], [1, 0.3, -0.66, 0, 1.04]]),
      foe(Array.from({ length: 18 }, (_, i): FoeCue => {
        const [k, a] = [i / 17, i * 1.15];
        return [i % 2 === 0 ? 'idle' : 'cast', 0.14 + k * 0.76, 0.3 + Math.sin(a) * 0.74 * (1 - k * 0.85), -0.24 - Math.cos(a) * 0.4 * (1 - k * 0.8), Math.sin(a) * 30, 0.74 - k * 0.14];
      }).concat([['hit', 0.94, 0.3, -0.34, 0, 0.6], ['hit', 1, 0.3, -0.34, 0, 0.72]]), true),
      ana([...arrive('stand'), ['up', 0.3, -0.62, FLOOR - 0.04, 0, 0.85], ['up', 0.4, -0.62, FLOOR, 0, 0.85], ['smug', 0.5, -0.62, FLOOR, 0, 0.85], ['smug', 0.9, -0.62, FLOOR, 0, 0.85], ['ready', 1, -0.62, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      const glow = spotAt(s, 0.3, -0.42);
      for (let i = 0; i < 4; i++) crew.debris.ring(glow, s.w * 0.7, i % 2 === 0 ? 'y' : 'w', s.ms * (0.38 + i * 0.14));
      beat(crew, s, [0.5, 0.58, 0.66, 0.74, 0.82], (i) => crew.debris.burst('spark', glow, 4 + i * 2, 2));
      beat(crew, s, [0.9, 0.95], (i) => {
        crew.debris.burst('flame', glow, 26 + i * 16, 4);
        crew.shake(2 + i * 2);
      });
    }),
    end: play([
      thing(PIECES.lamp, [[0, 0.3, -0.66, 0, 1.04], [0.14, 0.3, -0.66, 9, 1], [0.3, 0.3, -0.66, -7, 1], [0.46, 0.3, -0.66, 5, 1], [0.7, 0.3, -0.66, 0, 1], [1, 0.3, -0.66, 0, 1]]),
      thing((s) => part(s, s.poses.hit), [[0, 0.3, -0.34, 0, 0.72], [0.1, 0.3, -0.3, 8, 0.66, 0.66, DARK], [0.24, 0.3, -0.26, -8, 0.64, 0.64, DARK], [0.5, 0.36, 0.3, 90, 0.6, 0.6, DARK], [0.56, 0.36, 0.26, 84, 0.6, 0.6, DARK], [0.62, 0.36, 0.3, 90, 0.6, 0.6, DARK], [1, 0.36, 0.3, 90, 0.6, 0.6, DARK]]),
      ana(party(0.3), false),
    ], (crew, s) => {
      crew.debris.burst('flame', spotAt(s, 0.3, -0.34), 34, 6);
      crew.debris.burst('wing', spotAt(s, 0.3, -0.34), 24, 4, 80);
      crew.shake(3);
      beat(crew, s, [0.5], (_, p) => {
        crew.debris.dust(p(0.36, 0.46), s.w, 14);
        crew.debris.burst('wing', p(0.36, 0.3), 14, 3);
      });
    }),
  },
  // Devolver ao remetente: ela o dobra, carimba e enfia na caixa de correio.
  carteiro: {
    fall: play([
      foe([['idle', 0.12, 0.1, 0, 0, 1], ['idle', 0.3, 0.1, 0, 0, 1], ['hit', 0.34, 0.1, 0, -5, 1.04], ['hit', 0.42, 0.1, 0.06, 5, 1.1, 0.8], ['hit', 0.5, 0.1, 0.2, 0, 0.8, 0.44], ['hit', 0.54, 0.1, 0.24, 0, 0.6, 0.1], ['hit', 0.55, 0.1, 0.24, 0, 0.6, 0.1, GONE], ['hit', 1, 0.1, 0.24, 0, 0.6, 0.1, GONE]], true),
      thing(PROP.carteiro, [[0, 0.1, 0.24, 0, 0.6, 0.1, GONE], [0.53, 0.1, 0.24, 0, 0.6, 0.1, GONE], [0.56, 0.1, 0.16, 0, 0.8, 0.4], [0.62, 0.1, 0.1, 0, 0.84, 0.9], [0.7, 0.1, 0.12, 0, 0.92, 0.72], [0.76, 0.1, 0.1, -4, 0.8], [0.82, 0.1, 0.1, -4, 0.8], [0.9, 0.5, -0.7, 160, 0.6], [0.97, 0.9, -0.06, 350, 0.36], [0.98, 0.9, -0.06, 350, 0.3, 0.3, GONE], [1, 0.9, 0, 350, 0.3, 0.3, GONE]]),
      thing(PIECES.stamp, [[0, 0.1, -2.4, 0, 0.7], [0.58, 0.1, -1.6, 12, 0.7], [0.7, 0.1, -0.2, 0, 0.8, 0.7], [0.75, 0.1, -0.26, 0, 0.74], [0.84, 0.1, -1.8, -14, 0.7], [1, 0.1, -2.6, 0, 0.7]]),
      thing(PIECES.mailbox, [[0, 0.9, 1.8, 0, 0.9], [0.7, 0.9, 1.6, 0, 0.9], [0.8, 0.9, 0.1, 0, 0.9, 1.04], [0.86, 0.9, 0.18, 0, 0.95, 0.85], [0.95, 0.9, 0.16, 0, 0.9], [0.98, 0.9, 0.18, 7, 0.96, 0.84], [1, 0.9, 0.16, 0, 0.9]]),
      ana([...arrive('ready', -0.6), ...work('ready', 'strike', 0.32, 0.52, 5, -0.52), ['up', 0.62, -0.6, FLOOR, 0, 0.85], ['strike', 0.7, -0.54, FLOOR, 6, 0.85], ['ready', 0.8, -0.56, FLOOR, -6, 0.85], ['strike', 0.86, -0.5, FLOOR, 8, 0.85], ['strike', 1, -0.56, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.34, 0.42, 0.5], (i, p) => {
        crew.debris.burst('letter', p(0.1, 0), 10 + i * 4, 4);
        crew.shake(1.4);
      });
      beat(crew, s, [0.7], (_, p) => {
        crew.debris.ring(p(0.1, 0.1), s.w * 0.7, 'r');
        crew.debris.burst('ink', p(0.1, 0.1), 14, 5);
        crew.shake(5);
      });
      beat(crew, s, [0.97], (_, p) => crew.debris.burst('letter', p(0.9, -0.1), 8, 3));
    }),
    end: play([
      thing(PIECES.mailbox, [[0, 0.9, 0.16, 0, 0.9], [0.1, 0.9, 0.18, 0, 1.1, 0.72], [0.2, 0.9, 0.1, 0, 0.8, 1.1], ...Array.from({ length: 6 }, (_, i): Mid => [0.28 + i * 0.05, 0.9, 0.16, i % 2 === 0 ? 7 : -7, 0.9]), [0.64, 0.9, 0.16, 0, 0.9], [1, 0.9, 0.16, 0, 0.9]]),
      thing((s) => part(s, band(s.poses.hit, 0, 7)), [[0, 0.9, -0.1, 0, 0.3, 0.3, GONE], [0.52, 0.9, -0.1, 0, 0.3, 0.3, GONE], [0.58, 0.9, -0.7, 20, 0.6], [0.72, 0.9, -0.06, 0, 0.66, 0.5], [0.8, 0.9, -0.1, 0, 0.6], [1, 0.9, -0.1, 0, 0.6]]),
      ana(party(0.2, -0.56), false),
    ], (crew, s) => {
      crew.debris.rain('letter', 60, s.ms * 0.7, 80);
      beat(crew, s, [0.1, 0.55], (i, p) => {
        crew.debris.burst('letter', p(0.9, -0.1), 18 + i * 10, 5);
        crew.shake(2.4);
      });
    }),
  },
  // Maçã, no fim das contas, é sobremesa.
  professora: {
    fall: play([
      ...[0, 1, 2, 3].map((n) => thing((s) => part(s, n === 3 ? core(s.poses.hit) : n === 0 ? s.poses.idle : bitten(s.poses.hit, BITES.slice(0, n))), (): readonly Mid[] => {
        const cuts = [0.4, 0.58, 0.76];
        const stage = (k: number): number => cuts.filter((c) => k >= c).length;
        const steps: Mid[] = [[0.14, 0.24, 0, 0, 1], [0.3, 0.24, 0, 0, 1], ...cuts.flatMap((c, i): Mid[] => [[c - 0.05, 0.24, -0.04, 0, 0.94, 1.08], [c, 0.24 + (i === 1 ? 0.06 : -0.06), 0.04, i === 1 ? 11 : -11, 1.14, 0.84], [c + 0.07, 0.24, 0, 0, 1]]), [0.9, 0.24, 0, 8, 1], [0.95, 0.24, 0, -8, 1], [1, 0.24, 0, 0, 1]];
        return steps.flatMap(([k, x, y, turn, sx, sy = sx], i): Mid[] => {
          const [on, was] = [stage(k) === n, i > 0 && stage(steps[i - 1]![0]) === n];
          const shown: Mid = [k, x, y, turn, sx, sy, { opacity: on ? 1 : 0 }];
          return i === 0 || on === was ? [shown] : [[k - 0.0004, x, y, turn, sx, sy, { opacity: was ? 1 : 0 }], shown];
        });
      }, true)),
      ana([...arrive('ready', -0.6), ...[0.4, 0.58, 0.76].flatMap((k, i) => [['ready', k - 0.09, -0.56, FLOOR, -8, 0.85], ['strike', k, i === 1 ? -0.3 : -0.34, FLOOR - 0.05, 12, 0.9], ['cheer', k + 0.06, -0.58, FLOOR, 0, 0.85]] as const), ['smug', 0.9, -0.6, FLOOR, 0, 0.85], ['smug', 1, -0.6, FLOOR, 0, 0.85]]),
    ], (crew, s) => beat(crew, s, [0.4, 0.58, 0.76], (i, p) => {
      const at = p(0.24 + (i === 1 ? -0.32 : 0.32), i === 2 ? 0.26 : 0.06);
      crew.debris.burst('pulp', at, 26, 5.4);
      crew.debris.ring(at, s.w * 0.42, 'w');
      crew.shake(3.4);
    })),
    end: play([
      thing((s) => part(s, core(s.poses.hit)), [[0, 0.24, 0, 0], [0.12, 0.24, 0, -10], [0.22, 0.24, 0, 14], [0.4, 0.5, 0.14, 92], [0.5, 0.5, 0.08, 84], [0.6, 0.52, 0.14, 96], [1, 0.52, 0.14, 96]]),
      thing(PIECES.pie, [[0, 0.1, -2.6, 0, 0.8], [0.52, 0.1, -1.6, 0, 0.8], [0.7, 0.1, 0.3, 0, 1, 0.7], [0.78, 0.1, 0.2, 0, 0.84, 0.92], [0.86, 0.1, 0.24, 0, 0.88], [1, 0.1, 0.24, 0, 0.88]]),
      ana(party(), false),
    ], (crew, s) => {
      crew.debris.burst('leaf', spotAt(s, 0.4, -0.4), 14, 4);
      beat(crew, s, [0.4, 0.7], (i, p) => {
        crew.debris.dust(p(i === 0 ? 0.5 : 0.1, 0.44), s.w * 1.2, 22);
        crew.debris.burst(i === 0 ? 'pulp' : 'crumb', p(i === 0 ? 0.5 : 0.1, 0.3), 20, 4.4);
        crew.shake(3.6);
      });
    }),
  },
  // Quem apaga o Autor é ela, com a borracha dele. A última palavra também é dela.
  autor: {
    fall: play([
      thing((s) => part(s, s.poses.hit), () => {
        const passes = Array.from({ length: 11 }, (_, i): Mid => [0.4 + i * 0.05, 0.3 + (i % 2 === 0 ? -0.014 : 0.014), 0, i % 2 === 0 ? -2 : 2, 1, 1, clip(i * 10, 0)]);
        return [[0.12, 0.3, 0, 0, 1, 1, clip(0, 0)], [0.3, 0.3, 0, 0, 1, 1, clip(0, 0)], [0.36, 0.34, 0, 6, 1.02, 1.02, clip(0, 0)], ...passes, [1, 0.3, 0, 0, 1, 1, clip(100, 0)]];
      }, true),
      thing(PROP.autor, [[0, 0.8, -0.4, 0, 0.3, 0.3, GONE], [0.16, 0.7, -0.4, 10, 0.5], [0.26, -0.3, -0.2, -300, 0.5], [0.34, 0.1, -0.5, -360, 0.56], ...Array.from({ length: 11 }, (_, i): Mid => [0.4 + i * 0.05, 0.3 + (i % 2 === 0 ? -0.4 : 0.4), i * 0.092 - 0.44, i % 2 === 0 ? -14 : 14, 0.56]), [1, 0.1, 0.4, -20, 0.56]]),
      ana([...arrive('up', -0.66), ['ready', 0.3, -0.62, FLOOR, -6, 0.85], ...work('strike', 'ready', 0.4, 0.92, 11, -0.56), ['cheer', 1, -0.62, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      crew.debris.draw(zigzag(spotAt(s, 0.3, 0), s.w * 0.84, s.w * 0.94, 10), 'w', s.ms * 0.5, 3, s.ms * 0.4, 26);
      beat(crew, s, Array.from({ length: 11 }, (_, i) => 0.4 + i * 0.05), (i, p) => {
        crew.debris.burst('rubber', p(0.3 + (i % 2 === 0 ? -0.36 : 0.36), i * 0.092 - 0.44), 9, 4);
        crew.shake(1.2);
      });
    }),
    end: play([
      thing((s) => part(s, slice(band(s.poses.idle, 0, 9), 0, 24)), [[0, 0.3, -1.4, 0, 0.9], [0.18, 0.12, -0.9, -26, 0.9], [0.32, 0.44, -0.5, 24, 0.9], [0.46, 0.2, -0.1, -18, 0.9], [0.58, 0.3, 0.42, 0, 0.98, 0.8], [0.66, 0.3, 0.38, 0, 0.9], [1, 0.3, 0.38, 0, 0.9]]),
      ana(party(0.1, -0.62), false),
    ], (crew, s) => {
      boom(crew, { ...s, at: spotAt(s, 0.3, 0) }, 'rubber', 40, 'w');
      // Ponto final: um X bem grande, dela.
      const [cx, r] = [0.3, 0.34];
      crew.debris.draw([spotAt(s, cx - r, -r), spotAt(s, cx + r, r)], 'p', s.ms * 0.1, 5, s.ms * 0.66, 60);
      crew.debris.draw([spotAt(s, cx + r, -r), spotAt(s, cx - r, r)], 'p', s.ms * 0.1, 5, s.ms * 0.78, 60);
      beat(crew, s, [0.76, 0.88], () => crew.shake(2.6));
    }),
  },
};

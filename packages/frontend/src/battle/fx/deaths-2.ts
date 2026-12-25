/** Derrotas da Traça, do Carteiro, da Professora e do Autor (SPEC-029 §2.2). */

import type { EnemyId } from '@ttt/shared/contracts';
import { at, boom, clip, fall, settle, type Death } from './death-kit';
import { PROP, off } from './props';
import { zigzag } from './shows';
import { HIDE, band, bitten, part, slice, spotAt, track, type Mid, type Rows } from './skit';

const BITES = [[21, 13, 6], [2, 15, 6], [21, 20, 5]] as const;
const core = (rows: Rows): Rows => bitten(rows, [...BITES, [2, 9, 4.5]]);

export const RIVAL_DEATHS: Readonly<Record<Extract<EnemyId, 'traca' | 'carteiro' | 'professora' | 'autor'>, Death>> = {
  // Gira em volta da luz, chega perto demais e pega fogo.
  traca: {
    fall: {
      parts: (sprite) => [part(sprite, sprite.poses.hit), part(sprite, sprite.poses.cast)],
      frames: (s) => {
        const turns = 16;
        const orbit = Array.from({ length: turns }, (_, i): Mid => {
          const [k, a] = [i / (turns - 1), (i / turns) * Math.PI * 4.4];
          return [0.22 + k * 0.62, Math.sin(a) * 0.72 * (1 - k), -Math.cos(a) * 0.5 * (1 - k), Math.sin(a) * 28, 0.72 - k * 0.1];
        });
        const wings = (open: number): Keyframe[] => fall(s, [...orbit, [1, 0, 0, 0, 0.6]]).map((f, i) => (i < 2 ? { ...f, opacity: 1 - open } : { ...f, opacity: i % 2 === open ? 1 : 0, easing: 'steps(1, end)' }));
        return [wings(0), wings(1)];
      },
      show: (crew, s) => {
        for (let i = 0; i < 14; i++) crew.after(s.ms * (0.14 + i * 0.055), () => crew.debris.burst('spark', s.at, 3 + Math.floor(i / 3), 1.6));
        at(crew, s, [0.2, 0.5], () => crew.debris.ring(s.at, s.w * 0.5, 'y'));
        at(crew, s, [0.72, 0.79, 0.86, 0.93], (i) => {
          crew.debris.burst('flame', s.at, 20 + i * 8, 3);
          crew.shake(1 + i * 0.4);
        });
      },
    },
    end: {
      parts: (sprite) => [part(sprite, slice(sprite.poses.hit, 0, 8)), part(sprite, slice(sprite.poses.hit, 16, 24))],
      frames: (s) => [-1, 1].map((side) => track(s, [[0, 0, 0, 0, 0.6], [0.2, side * 0.3, -0.24, side * 40, 0.6], [0.4, side * 0.12, -0.05, side * -30, 0.6], [0.6, side * 0.42, 0.14, side * 34, 0.6], [0.8, side * 0.3, 0.36, side * 80, 0.6], [1, side * 0.3, 0.38, side * 84, 0.6]])),
      show: (crew, s, sprite) => {
        crew.debris.breakup(slice(sprite.poses.hit, 7, 17), s.at, s.w * 0.6, 'flutter');
        crew.debris.burst('flame', s.at, 30, 5);
        crew.debris.burst('wing', s.at, 26, 4, 100);
        crew.debris.ring(s.at, s.w * 0.8, 'y');
        crew.shake(3);
      },
    },
  },
  // É dobrado dentro de um envelope, carimbado e despachado.
  carteiro: {
    fall: {
      parts: (sprite) => [part(sprite, band(sprite.poses.hit, 7)), PROP.carteiro, part(sprite, band(sprite.poses.hit, 0, 7))],
      frames: (s) => [
        fall(s, [[0.3, 0, 0, 5], [0.38, 0, 0, -5], [0.46, 0, 0, 0, 1.06, 0.94], [0.56, 0, 0.02, 0, 0.9, 0.4], [0.62, 0, 0.04, 0, 0.7, 0.08], [0.63, 0, 0.04, 0, 0.7, 0.08, HIDE], [1, 0, 0, 0, 0.7, 0.08, HIDE]]),
        track(s, [[0, 0, 0.04, 0, 0.1, 0.1, HIDE], [0.55, 0, 0.04, 0, 0.7, 0.05, HIDE], [0.6, 0, 0.04, 0, 0.9, 0.2], [0.68, 0, 0, 0, 0.95, 1.08], [0.74, 0, 0, 0, 0.95], [0.8, 0, 0.03, 0, 1.08, 0.82], [0.87, 0, 0, -6, 0.95], [1, 0, 0, -6, 0.95]]),
        fall(s, [[0.32, 0.06, -0.2, 14], [0.44, 0.16, -0.5, 30], [0.6, 0.36, -0.34, -20], [0.76, 0.3, 0.02, 16], [0.88, 0.4, 0.42, 0], [1, 0.4, 0.42, 0]]),
      ],
      show: (crew, s) => {
        crew.debris.flock('letter', s.at, 40, 620, (s.ms * 0.36) / 40, s.ms * 0.14);
        at(crew, s, [0.8], () => {
          crew.debris.ring(s.at, s.w * 0.62, 'r');
          crew.debris.burst('ink', s.at, 10, 4);
          crew.shake(4.5);
        });
        const [a, b] = [spotAt(s, -0.2, 0.12), spotAt(s, 0.2, -0.12)];
        crew.debris.draw([a, b], 'r', 60, 3, s.ms * 0.8, 24);
      },
    },
    end: {
      parts: (sprite) => [PROP.carteiro, part(sprite, band(sprite.poses.hit, 0, 7))],
      frames: (s) => {
        const out = s.room.w / s.w;
        return [track(s, [[0, 0, 0, -6, 0.95], [0.16, 0.14, 0.04, 8, 1.05, 0.85], [0.5, -out * 0.55, -0.7, -24, 0.7], [0.62, -out, -1.1, -30, 0.5], [1, -out, -1.1, -30, 0.5, 0.5, HIDE]]), track(s, [[0, 0.4, 0.42], [1, 0.4, 0.42]])];
      },
      show: (crew, s) => {
        crew.debris.gust('dash', -1, 20, s.ms * 0.3, s.ms * 0.14);
        crew.debris.burst('letter', s.at, 26, 5.5);
        crew.debris.rain('letter', 26, s.ms * 0.4, 260);
        at(crew, s, [0.16], () => crew.shake(2.4));
      },
    },
  },
  // Maçã é para comer: três mordidas e sobra o caroço.
  professora: {
    fall: {
      parts: (sprite) => [0, 1, 2, 3].map((n) => part(sprite, n === 3 ? core(sprite.poses.hit) : bitten(sprite.poses.hit, BITES.slice(0, n)))),
      frames: (s) => {
        const bites = [0.34, 0.54, 0.74];
        return [0, 1, 2, 3].map((n) =>
          fall(s, [[0.26, 0, 0], ...bites.flatMap((k, i): Mid[] => [[k - 0.03, 0, 0], [k, (i === 1 ? 1 : -1) * 0.08, 0.03, i === 1 ? 9 : -9, 1.1, 0.88], [k + 0.08, 0, 0]]), [0.9, 0, 0, 5], [0.95, 0, 0, -5], [1, 0, 0]]).map((f) => {
            const k = f['offset'] as number;
            return { ...f, opacity: bites.filter((bite) => k >= bite).length === n ? 1 : 0 };
          }),
        );
      },
      show: (crew, s) => at(crew, s, [0.34, 0.54, 0.74], (i) => {
        const side = i === 1 ? -1 : 1;
        crew.debris.burst('pulp', spotAt(s, side * 0.32, i === 2 ? 0.26 : 0.06), 18, 4.6);
        crew.debris.ring(spotAt(s, side * 0.32, i === 2 ? 0.26 : 0.06), s.w * 0.36, 'w');
        crew.shake(2.6);
      }),
    },
    end: {
      parts: (sprite) => [part(sprite, core(sprite.poses.hit))],
      frames: (s) => [track(s, [[0, 0, 0], [0.12, 0, 0, -8], [0.24, 0, 0, 12], [0.44, 0.24, 0.16, 92], [0.54, 0.24, 0.1, 84], [0.64, 0.26, 0.16, 96], [1, 0.26, 0.16, 96]])],
      show: (crew, s) => {
        crew.debris.burst('chalk', s.at, 40, 6.5);
        crew.debris.burst('leaf', spotAt(s, 0.2, -0.4), 12, 4);
        at(crew, s, [0.44], () => {
          crew.debris.dust(spotAt(s, 0.24, 0.4), s.w * 1.2, 24);
          crew.debris.burst('pulp', spotAt(s, 0.24, 0.3), 18, 4);
          crew.shake(4);
        });
      },
    },
  },
  // A própria borracha o apaga, linha por linha; a pena fica sem dono.
  autor: {
    fall: {
      parts: (sprite) => [part(sprite, sprite.poses.hit), PROP.autor],
      frames: (s) => {
        const passes = Array.from({ length: 11 }, (_, i) => ({ k: 0.32 + i * 0.058, done: i / 10, side: i % 2 === 0 ? -1 : 1 }));
        return [
          fall(s, [[0.26, 0, 0, 0, 1, 1, clip(0, 0)], ...passes.map(({ k, done, side }): Mid => [k, side * -0.012, 0, side, 1, 1, clip(done * 100, 0)]), [1, 0, 0, 0, 1, 1, clip(100, 0)]]),
          track(s, [[0, 1.2, -1, 0, 0.5, 0.5, HIDE], [0.2, 0.8, -0.8, 40, 0.5], [0.29, -0.4, -0.46, -10, 0.5], ...passes.map(({ k, done, side }): Mid => [k, side * 0.42, done * 0.94 - 0.46, side * 12, 0.5]), [1, 0.5, 0.42, 20, 0.5]]),
        ];
      },
      show: (crew, s) => {
        crew.debris.draw(zigzag(s.at, s.w * 0.84, s.w * 0.94, 10), 'w', s.ms * 0.58, 3, s.ms * 0.32, 26);
        for (let i = 0; i < 10; i++) crew.after(s.ms * (0.34 + i * 0.058), () => {
          crew.debris.burst('rubber', off(s.at, (i % 2 === 0 ? 0.36 : -0.36) * s.w, (i / 10 - 0.46) * s.w), 8, 3.8);
          crew.shake(1);
        });
      },
    },
    end: {
      parts: (sprite) => [part(sprite, band(sprite.poses.idle, 0, 9))],
      frames: (s) => [settle(s, 0, 0.5, 26)],
      show: (crew, s) => {
        boom(crew, s, 'rubber', 44, 'w');
        crew.debris.burst('ink', s.at, 24, 5, 160);
      },
    },
  },
};

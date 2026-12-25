/** Peças dos desfechos com dois atores (SPEC-030 §2.5): o chefe, a Dona Ana e o objeto de cena. */

import type { BodyPose } from '../../characters/hero-body';
import type { EnemyPose, Sprite } from '../../characters/types';
import { acted, foeParts, heroParts, hers, loop, type Cue } from './acting';
import type { Crew } from './crew';
import type { Point } from './debris';
import { spotAt, track, type Mid, type Part, type Skit, type Spot } from './skit';

export type Foe = Sprite<EnemyPose>;
export type HeroCue = Cue<BodyPose>;
export type FoeCue = Cue<EnemyPose>;
type Paths = (s: Spot) => readonly Keyframe[][];

/** Um ator ou objeto: os desenhos e os caminhos, na mesma ordem. */
export interface Role {
  readonly parts: (sprite: Foe) => readonly Part[];
  readonly paths: Paths;
}

/** `home`: entra saltando do retrato dela; senão, já está em cena. */
export const ana = (cues: readonly HeroCue[], home = true): Role => {
  const poses = [...new Set(cues.map(([pose]) => pose))];
  return { parts: () => heroParts(poses), paths: (s) => acted(hers(s), poses, cues, { home }) };
};
export const foe = (cues: readonly FoeCue[], home = false): Role => {
  const poses = [...new Set(cues.map(([pose]) => pose))];
  return { parts: (sprite) => foeParts(sprite, poses), paths: (s) => acted(s, poses, cues, { home }) };
};
/** Objeto, ou recorte do próprio chefe. */
export const thing = (sprite: Part | ((foe: Foe) => Part), mids: readonly Mid[] | ((s: Spot) => readonly Mid[]), home = false): Role => ({
  parts: (enemy) => [typeof sprite === 'function' ? sprite(enemy) : sprite],
  paths: (s) => [track(s, typeof mids === 'function' ? mids(s) : mids, { home })],
});

export const play = (roles: readonly Role[], show?: Skit['show']): Skit => ({
  parts: (sprite) => roles.flatMap((role) => role.parts(sprite)),
  frames: (s) => roles.flatMap((role) => role.paths(s)),
  ...(show === undefined ? {} : { show }),
});

/** Lugar da Dona Ana, à esquerda, com os pés no chão da cena. */
export const LEFT = -0.62;
export const FLOOR = 0.12;
export const arrive = (pose: BodyPose = 'stand', x = LEFT): HeroCue[] => [['step', 0.1, x + 0.05, FLOOR - 0.4, -8, 0.9], ['step', 0.17, x, FLOOR + 0.05, 0, 0.96, 0.7], [pose, 0.22, x, FLOOR, 0, 0.85]];
export const work = (a: BodyPose, b: BodyPose, from: number, to: number, times: number, x = LEFT): HeroCue[] => loop(a, b, from, to, times, (i) => [x + (i % 2 === 0 ? 0 : 0.03), FLOOR, i % 2 === 0 ? -3 : 4, 0.85]);
export const party = (from = 0.1, x = LEFT): HeroCue[] => [['cheer', 0, x, FLOOR, 0, 0.85], ...loop<BodyPose>('cheer', 'cheer2', from, 1, 8, (i): readonly [number, number, number, number] => [x, FLOOR - (i % 2 === 0 ? 0.16 : 0), i % 2 === 0 ? 5 : -5, 0.85])];
/** O chefe rindo no lugar dele, à direita. */
export const gloat = (from: number, to: number, times: number, x = 0.62, size = 0.9): FoeCue[] => loop<EnemyPose>('cast', 'idle', from, to, times, (i): readonly [number, number, number, number, number] => [x, FLOOR - (i % 2 === 0 ? 0.08 : 0), i % 2 === 0 ? 5 : -4, size, size * (i % 2 === 0 ? 1.05 : 0.95)]);
/** Ela aguenta tremendo até `to`. */
export const shiver = (from: number, to: number, n = 6, x = -0.4): HeroCue[] => Array.from({ length: n }, (_, i): HeroCue => ['hurt', from + ((to - from) * i) / Math.max(1, n - 1), x + (i % 2 === 0 ? 0.015 : -0.015), FLOOR, i % 2 === 0 ? 3 : -3, 0.9]);
export const enterFoe = (x = 0.62, size = 0.9): FoeCue[] => [['idle', 0.1, x, FLOOR - 0.3, 6, size], ['idle', 0.17, x, FLOOR + 0.05, 0, size * 1.12, size * 0.8], ['idle', 0.22, x, FLOOR, 0, size]];

export const beat = (crew: Crew, s: Spot, ks: readonly number[], run: (i: number, at: (dx: number, dy: number) => Point) => void): void => ks.forEach((k, i) => crew.after(s.ms * k, () => run(i, (dx, dy) => spotAt(s, dx, dy))));
export const GONE = { opacity: 0 } as const;
export const DARK = { filter: 'brightness(0.15)' } as const;
export const FLASH = { filter: 'invert(1) brightness(1.6)' } as const;
export const PLAIN = { filter: 'none' } as const;

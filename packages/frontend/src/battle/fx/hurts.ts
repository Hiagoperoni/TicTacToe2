/** Como cada inimigo leva a pancada (SPEC-029 §2.1): sai do retrato, apanha do jeito dele e volta. */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import type { BitId } from './bits';
import type { Crew } from './crew';
import { PROP } from './props';
import { HIDE, band, part, slice, spotAt, track, type Mid, type Skit, type Spot } from './skit';

/** Momento em que o golpe acerta. */
export const HIT = 0.24;
const trip = (s: Spot, mids: readonly Mid[], turn = 0): Keyframe[] => track(s, [[0.15, 0, 0], [HIT, 0, 0], ...mids, [0.88, 0, 0, turn]], { home: true, back: true, turn });
/** Tudo o que voa cresce com o tamanho do golpe. */
const splash = (crew: Crew, s: Spot, bit: BitId, count: number, force = 4, dy = 0, at = HIT): void =>
  crew.after(s.ms * at, () => crew.debris.burst(bit, spotAt(s, 0, dy), Math.round(count * (0.7 + s.power)), force * (0.9 + s.power * 0.5)));

export const HURTS: Readonly<Record<EnemyId, Skit>> = {
  // A ponta quebra e sai voando; o lápis vibra como régua na beira da mesa.
  aprendiz: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 0, 18)), part(sprite, band(sprite.poses.hit, 18))],
    frames: (s) => [
      trip(s, [[0.3, 0.05, 0, 22], [0.37, -0.04, 0, -19], [0.44, 0.03, 0, 15], [0.51, -0.03, 0, -12], [0.58, 0.02, 0, 8], [0.65, 0, 0, -5], [0.72, 0, 0, 2]]),
      track(s, [[0.15, 0, 0], [HIT, 0, 0], [0.45, -0.5, -0.5, 260], [0.68, -0.85, 0.35, 620], [0.7, -0.85, 0.35, 620, 1, 1, HIDE], [1, 0, 0, 0, 1, 1, HIDE]], { home: true }),
    ],
    show: (crew, s) => {
      splash(crew, s, 'ink', 8, 4, 0.35);
      splash(crew, s, 'scrap', 9, 3.5);
    },
  },
  // As pás disparam ao contrário e a torre quase tomba.
  moinho: {
    parts: (sprite) => [part(sprite, sprite.poses.cast), PROP.moinho],
    frames: (s) => {
      const tilt: Mid[] = [[0.36, 0.1, 0.02, 17], [0.5, -0.06, 0.01, -11], [0.63, 0.04, 0, 7], [0.75, -0.01, 0, -3]];
      const hub = (offset: number, dx: number, turn: number): Mid => [offset, dx, -0.12, turn, 0.92];
      return [trip(s, tilt), track(s, [hub(0.15, 0, 0), hub(HIT, 0, 40), hub(0.36, 0.17, -260), hub(0.5, -0.1, -620), hub(0.63, 0.06, -860), hub(0.75, -0.02, -1_010), hub(0.88, 0, -1_080)], { home: true, back: true, turn: -1_080 })];
    },
    show: (crew, s) => {
      splash(crew, s, 'leaf', 10, 4);
      splash(crew, s, 'blade', 6, 4.5);
    },
  },
  // A cartola pula da cabeça e as moedas escapam do paletó.
  agiota: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 7)), part(sprite, band(sprite.poses.hit, 0, 7))],
    frames: (s) => [
      trip(s, [[0.3, 0, 0.06, 0, 1.18, 0.8], [0.4, 0, -0.03, 0, 0.92, 1.1], [0.5, 0, 0, -5], [0.62, 0, 0, 5], [0.72, 0, 0.02, 0, 1.06, 0.95]]),
      trip(s, [[0.36, 0.1, -0.42, 70], [0.5, 0.12, -0.55, 200], [0.62, 0.05, -0.34, 320], [0.72, 0, 0.02, 360]], 360),
    ],
    show: (crew, s) => {
      splash(crew, s, 'coin', 16, 5, 0.2);
      splash(crew, s, 'coin', 8, 3, 0.2, 0.7);
    },
  },
  // Bola de borracha: achata, quica duas vezes e dá uma volta no ar.
  apressado: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => [trip(s, [[0.3, 0, 0.16, 0, 1.5, 0.5], [0.44, -0.12, -0.36, -180, 0.9, 1.12], [0.56, 0, 0.14, -360, 1.32, 0.66], [0.67, 0.06, -0.16, -360, 0.95, 1.06], [0.77, 0, 0.08, -360, 1.14, 0.86], [0.8, 0, 0, -360]], -360)],
    show: (crew, s) => {
      splash(crew, s, 'dash', 8, 3);
      for (const k of [0.3, 0.56, 0.77]) crew.after(s.ms * k, () => crew.debris.dust(spotAt(s, 0, 0.42), s.w, 7));
    },
  },
  // O vidro trinca, pisca e solta cacos.
  espelho: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => {
      const flash: Keyframe = { filter: 'brightness(2.2)' };
      const calm: Keyframe = { filter: 'none' };
      return [trip(s, [[HIT + 0.005, 0, 0, 0, 1, 1, calm], [0.27, 0.03, 0, 3, 1.05, 1.05, flash], [0.33, -0.03, 0, -3, 1, 1, calm], [0.4, 0.02, 0, 2, 1, 1, flash], [0.46, 0, 0, 0, 1, 1, calm], [0.72, 0, 0, 0, 1, 1, calm], [0.78, 0.02, 0, 3]])];
    },
    show: (crew, s) => {
      const center = spotAt(s, 0, -0.14);
      for (let i = 0; i < 5; i++) {
        const [cos, sin] = [Math.cos(i * 1.26 + 0.4), Math.sin(i * 1.26 + 0.4)];
        crew.debris.draw([center, spotAt(s, cos * 0.16 - sin * 0.04, -0.14 + sin * 0.16 + cos * 0.04), spotAt(s, cos * 0.32, -0.14 + sin * 0.32)], i % 2 === 0 ? 'w' : 'k', 90, 0.9, s.ms * HIT, 22);
      }
      splash(crew, s, 'shard', 16, 4.5, -0.1);
    },
  },
  // Sai rodopiando em volta de si, batendo asa e soltando pó.
  traca: {
    parts: (sprite) => [part(sprite, sprite.poses.hit), part(sprite, sprite.poses.cast)],
    frames: (s) => {
      const loop: Mid[] = Array.from({ length: 9 }, (_, i): Mid => [0.3 + i * 0.06, -Math.sin((i / 8) * Math.PI * 2) * 0.3, -(1 - Math.cos((i / 8) * Math.PI * 2)) * 0.2, i % 2 === 0 ? 24 : -20, 0.94]);
      const wings = (open: number): Keyframe[] => trip(s, loop).map((f, i, all) => (i < 3 || i > all.length - 3 ? { ...f, opacity: 1 - open } : { ...f, opacity: i % 2 === open ? 1 : 0, easing: 'steps(1, end)' }));
      return [wings(0), wings(1)];
    },
    show: (crew, s) => {
      splash(crew, s, 'wing', 14, 3.4);
      for (const k of [0.4, 0.52, 0.64]) crew.after(s.ms * k, () => crew.debris.burst('crumb', s.at, 4, 2));
    },
  },
  // O quepe voa, e a correspondência inteira escapa pela aba aberta.
  carteiro: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 7)), part(sprite, band(sprite.poses.hit, 0, 7))],
    frames: (s) => [
      trip(s, [[0.31, 0, 0.05, 0, 1.12, 0.78], [0.4, 0, -0.08, 0, 0.94, 1.16], [0.5, 0, 0.02, 7], [0.6, 0, 0, -7], [0.7, 0, 0, 4]]),
      trip(s, [[0.4, 0.16, -0.36, 40], [0.52, 0.22, -0.4, 14], [0.64, 0.1, -0.24, -18], [0.76, 0, 0.02, 0]]),
    ],
    show: (crew, s) => {
      splash(crew, s, 'letter', 16, 5, -0.15);
      splash(crew, s, 'letter', 7, 3, -0.15, 0.4);
    },
  },
  // A maçã rola pela mesa e volta, perdendo folha e giz.
  professora: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => [trip(s, [[0.3, 0, 0.04, 0, 1.14, 0.84], [0.46, -0.4, 0.02, -190], [0.54, -0.46, 0.02, -215], [0.74, 0.03, 0.02, 12], [0.8, 0, 0, -4]])],
    show: (crew, s) => {
      splash(crew, s, 'chalk', 14, 4.2);
      splash(crew, s, 'leaf', 5, 3, -0.3);
    },
  },
  // Bomba de tinta: o frasco amassa, espirra para cima, e a pena salta e cai de volta.
  autor: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 9)), part(sprite, band(sprite.poses.hit, 0, 9))],
    frames: (s) => [
      trip(s, [[0.31, 0, 0.14, 0, 1.2, 0.66], [0.4, 0, -0.05, 0, 0.9, 1.14], [0.5, 0, 0.03, 0, 1.06, 0.92], [0.62, 0, 0]]),
      trip(s, [[0.31, 0, 0.16], [0.44, -0.06, -0.5, -24], [0.56, 0.04, -0.52, 18], [0.7, 0, 0.05], [0.76, 0, -0.02]]),
    ],
    show: (crew, s) => {
      for (let i = 0; i < 3; i++) splash(crew, s, 'ink', 9, 4 + i, -0.1, HIT + 0.06 + i * 0.05);
      splash(crew, s, 'rubber', 6, 3, 0.2);
    },
  },
  // Salta de costas, de pelo eriçado, e cai em pé. Sempre em pé.
  gato: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => [trip(s, [[0.29, 0, 0.1, 0, 1.2, 0.74], [0.42, -0.1, -0.62, -150, 0.94, 1.08], [0.54, -0.04, -0.5, -300], [0.64, 0, 0.08, -360, 1.2, 0.76], [0.72, 0, -0.03, -360, 0.96, 1.06], [0.8, 0, 0, -360]], -360)],
    show: (crew, s) => {
      splash(crew, s, 'fur', 22, 4.6);
      crew.after(s.ms * 0.64, () => crew.debris.dust(spotAt(s, 0, 0.44), s.w * 1.2, 10));
    },
  },
  // A tampa pula, o vapor escapa, e ela tampa correndo.
  panela: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 9)), part(sprite, band(sprite.poses.hit, 0, 9))],
    frames: (s) => [
      trip(s, [[0.3, 0, 0.08, 0, 1.14, 0.8], [0.4, 0, 0, 5], [0.5, 0, 0, -5], [0.6, 0, 0, 4], [0.72, 0, 0.05, 0, 1.1, 0.88], [0.8, 0, 0]]),
      trip(s, [[0.36, 0.08, -0.5, 60], [0.5, 0.14, -0.62, 200], [0.62, 0.05, -0.3, 330], [0.72, 0, 0.06, 360], [0.8, 0, 0, 360]], 360),
    ],
    show: (crew, s) => {
      for (let i = 0; i < 5; i++) splash(crew, s, 'steam', 8, 3 + i * 0.4, -0.3, HIT + i * 0.08);
      splash(crew, s, 'bean', 12, 5, -0.2);
      crew.after(s.ms * 0.72, () => crew.shake(1.2));
    },
  },
  // O livro escancara e fecha de vergonha, mastigando as próprias folhas.
  diario: {
    parts: (sprite) => [part(sprite, slice(sprite.poses.hit, 0, 12)), part(sprite, slice(sprite.poses.hit, 12, 24))],
    frames: (s) => [-1, 1].map((side) => trip(s, [[0.31, side * 0.16, 0, side * 14], [0.38, side * 0.02, 0, 0, 0.94, 1.06], [0.46, side * 0.13, 0, side * 10], [0.54, side * 0.01, 0, 0, 0.96, 1.04], [0.62, side * 0.08, 0, side * 6], [0.7, 0, 0.02, 0, 1.05, 0.94]])),
    show: (crew, s) => {
      splash(crew, s, 'scrap', 16, 5);
      splash(crew, s, 'heart', 9, 4, 0, 0.42);
    },
  },
  // Fura como papel, ondula e esquece que doeu.
  branco: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => {
      const fade = (opacity: number): Keyframe => ({ opacity });
      return [trip(s, [[0.3, 0.06, 0, 6, 0.7, 1.1, fade(1)], [0.4, -0.1, -0.1, -9, 1.12, 0.9, fade(0.5)], [0.5, 0.12, -0.16, 9, 0.9, 1.08, fade(0.75)], [0.6, -0.08, -0.12, -6, 1.06, 0.95, fade(0.4)], [0.7, 0.04, -0.04, 3, 1, 1, fade(0.85)], [0.8, 0, 0, 0, 1, 1, fade(1)]])];
    },
    show: (crew, s) => {
      splash(crew, s, 'blank', 24, 4.4);
      splash(crew, s, 'scrap', 6, 3, 0, 0.4);
    },
  },
  // Roda no pé como moeda, e o dourado descasca.
  trofeu: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => [trip(s, [[0.29, 0.06, 0, 16], [0.36, 0, 0, 0, 0.2, 1], [0.42, -0.04, 0, -8, -1, 1], [0.48, 0, 0, 0, 0.2, 1], [0.54, 0.03, 0, 12, 1, 1], [0.62, 0, 0.02, -10], [0.7, 0, 0.02, 7], [0.78, 0, 0, -3]])],
    show: (crew, s) => {
      splash(crew, s, 'foil', 24, 5);
      splash(crew, s, 'spark', 8, 3.4, -0.2);
    },
  },
  // O capuz escorrega para os olhos dela; tateia, tropeça e arruma.
  bicho: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 14)), part(sprite, band(sprite.poses.hit, 0, 14))],
    frames: (s) => [
      trip(s, [[0.3, 0, 0.05, 0, 1.1, 0.86], [0.42, -0.16, 0, -9], [0.54, 0.14, 0, 9], [0.64, -0.05, 0, -4], [0.76, 0, 0]]),
      trip(s, [[0.3, 0, 0.12, 0, 1.1, 0.86], [0.42, -0.16, 0.1, -16], [0.54, 0.14, 0.1, 16], [0.64, -0.05, 0.08, -6], [0.7, 0, -0.1, 0, 0.96, 1.06], [0.76, 0, 0.02], [0.82, 0, 0]]),
    ],
    show: (crew, s) => {
      splash(crew, s, 'crayon', 20, 5);
      splash(crew, s, 'heart', 5, 3, -0.2, 0.7);
    },
  },
};

/** Borrão é gelatina: afunda, treme e respinga. */
const BLOT_HURT: Skit = {
  parts: (sprite) => [part(sprite, sprite.poses.hit)],
  frames: (s) => [trip(s, [[0.3, 0, 0.14, 0, 1.4, 0.6], [0.39, 0, -0.08, 0, 0.8, 1.24], [0.48, 0, 0.06, 0, 1.2, 0.82], [0.57, 0, -0.03, 0, 0.9, 1.1], [0.66, 0, 0.02, 0, 1.07, 0.94]])],
  show: (crew, s) => splash(crew, s, 'ink', 20, 4.6),
};
/** O Grande Borrão racha ao meio e se junta de novo. */
const ELITE_HURT: Skit = {
  parts: (sprite) => [part(sprite, slice(sprite.poses.hit, 0, 12)), part(sprite, slice(sprite.poses.hit, 12, 24))],
  frames: (s) => [-1, 1].map((side) => trip(s, [[0.36, side * 0.24, 0, side * 16], [0.5, side * 0.28, 0.02, side * 9], [0.62, side * -0.03, 0, 0, 0.92, 1.08], [0.72, 0, 0.02, 0, 1.08, 0.94]])),
  show: (crew, s) => {
    splash(crew, s, 'ink', 26, 5);
    splash(crew, s, 'spark', 8, 3.4);
  },
};
export const hurtOf = (enemy: EnemyId, rank: FoeRank): Skit => (rank === 'minion' ? BLOT_HURT : rank === 'elite' ? ELITE_HURT : HURTS[enemy]);

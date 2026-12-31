/** As derrotas do Apressado, do Espelho, do Gato e do Moinho, refeitas na SPEC-040: ela mexe nele e ele se desfaz aos poucos. */

import { HERO_BODY, type BodyPose } from '../../characters/hero-body';
import { boom, type Death } from './death-kit';
import { FLOOR, GONE, ana, arrive, beat, foe, party, play, thing, type FoeCue, type HeroCue, type Role } from './finale-kit';
import { PROP } from './props';
import { PIECES_4, glassAfter, hollow } from './set-pieces-4';
import { band, part, slice, spotAt, type Mid } from './skit';
import { TOOLS } from './tools';

/** Pancadas no vidro: em cada uma, ela e o reflexo batem ao mesmo tempo. */
const BLOWS = [0.52, 0.66, 0.8] as const;
const SHATTER = 0.95;
const X = 0.34;

/** Fica visível só entre `from` e `to`. */
function during(from: number, to: number, mid: (k: number) => Mid): Mid[] {
  const gone = (offset: number, [, dx, dy, turn = 0, sx = 1, sy = sx]: Mid): Mid => [offset, dx, dy, turn, sx, sy, GONE];
  return [...(from > 0 ? [gone(0, mid(from)), gone(from - 0.001, mid(from))] : []), mid(from), mid(to), ...(to < 1 ? [gone(to + 0.001, mid(to)), gone(1, mid(to))] : [])];
}
/** A Dona Ana do outro lado do vidro: menor, virada, da cintura para cima. */
const reflected = (pose: BodyPose, spans: readonly (readonly [number, number])[]): Role[] =>
  spans.map(([from, to]) => thing(part({ palette: HERO_BODY.palette, poses: HERO_BODY.poses }, slice(HERO_BODY.poses[pose], 6, 34).slice(1, 29).map((r) => r.slice(6, 34))), during(from, to, (k) => [k, X, -0.05, 0, -0.52, 0.52])));

/** Um andar do moinho tremendo com a torre; quem sai dela continua dali. */
const shaken = (from: number, to: number): Mid[] => Array.from({ length: 9 }, (_, i): Mid => [from + ((to - from) * i) / 8, 0.3 + (i % 2 === 0 ? 0.012 : -0.012), 0, i % 2 === 0 ? 1.5 : -1.5]);
/** O chinelo bate, volta para a mão dela e fica armado para o próximo. */
const hop = (hit: number, x: number, y: number, turn: number): Mid[] => [[hit, x, y, turn, 0.62, 0.5], [hit + 0.05, -0.12, y - 0.5, turn + 180, 0.5], [hit + 0.1, -0.46, -0.1, turn + 340, 0.46], ...(hit < 0.8 ? [[hit + 0.14, -0.52, -0.24, turn + 310, 0.46] as const] : [[1, -0.46, -0.1, turn + 360, 0.46] as const])];

export const REMADE_DEATHS: Readonly<Record<'apressado' | 'espelho' | 'gato' | 'moinho', Death>> = {
  // Quem vive correndo quer mais corda. Ela dá: a cada volta da chave ele estica, até a mola não aguentar.
  apressado: {
    fall: play([
      foe([
        ['cast', 0.1, 0.9, 0.05, -6, 1], ['cast', 0.16, 0.28, 0.05, 6, 1], ['cast', 0.24, X, 0, 0, 1],
        ...Array.from({ length: 12 }, (_, i): FoeCue => {
          const k = i / 11;
          return ['cast', 0.32 + i * 0.045, X + (i % 2 === 0 ? 1 : -1) * (0.008 + k * 0.03), -k * 0.05, (i % 2 === 0 ? 1 : -1) * (1 + k * 6), 1 - k * 0.2, 1 + k * 0.24];
        }),
        ['hit', 0.86, X, -0.02, 0, 0.74, 1.3], ['hit', 0.92, X, -0.02, 0, 0.72, 1.34], ['hit', 0.96, X, 0.08, 0, 1.3, 0.66], ['hit', 1, X, 0.02, 0, 1.12, 0.96],
      ], true),
      thing(PIECES_4.key, [[0, -0.5, 0.1, -90, 0.3, 0.3, GONE], [0.2, -0.46, 0, -90, 0.5], [0.28, -0.12, 0.04, -90, 0.5], ...Array.from({ length: 12 }, (_, i): Mid => [0.32 + i * 0.045, -0.1, 0.04, -90, 0.5 * (i % 2 === 0 ? 1 : -1), 0.5]), [0.86, -0.12, 0.04, -90, 0.5], [0.92, -0.14, 0.02, 700, 0.5], [1, -1.2, -1.3, 1_500, 0.5]]),
      ana([...arrive('ready', -0.6), ...Array.from({ length: 6 }, (_, i) => [['up', 0.32 + i * 0.09, -0.52, FLOOR, -4, 0.85], ['strike', 0.365 + i * 0.09, -0.48, FLOOR, 6, 0.85]] as const).flat(), ['smug', 0.86, -0.62, FLOOR, 0, 0.85], ['hurt', 0.95, -0.74, FLOOR, -6, 0.85], ['smug', 1, -0.7, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      crew.debris.gust('dash', -1, 14, s.ms * 0.1, s.ms * 0.04);
      beat(crew, s, [0.365, 0.455, 0.545, 0.635, 0.725, 0.815], (i, p) => {
        crew.debris.burst('spark', p(-0.02, 0.04), 4 + i * 2, 2 + i * 0.5);
        if (i > 1) crew.debris.burst('foil', p(X, -0.36), 3 + i * 2, 3 + i * 0.6);
        crew.shake(0.6 + i * 0.5);
      });
      beat(crew, s, [0.96], (_, p) => {
        crew.debris.ring(p(X, 0), s.w * 0.9, 'g');
        crew.shake(5);
      });
    }),
    // Mola, engrenagens e sinos para todo lado. O que sobra dele, pela primeira vez, dorme.
    end: play([
      ...([[-0.5, -1.1, 0.72, 0.44, 420], [0.44, -1.3, 0.96, 0.4, -500], [0.1, -1.5, -0.24, 0.46, 640]] as const).map(([x, y, land, floor, turn]) => thing(PIECES_4.gear, [[0, X, 0, 0, 0.3], [0.2, X + x, y, turn * 0.5, 0.36], [0.44, land, floor, turn, 0.32], [0.5, land, floor - 0.12, turn, 0.32], [0.58, land, floor, turn, 0.32, 0.28], [1, land, floor, turn, 0.32]])),
      thing(PIECES_4.spring, [[0, X, -0.1, 0, 0.5, 0.2], [0.08, X, -0.62, 0, 0.42, 1.1], [0.16, X, -0.36, 4, 0.5, 0.5], [0.24, X, -0.5, -6, 0.44, 0.84], [0.34, X, -0.4, 6, 0.48, 0.6], [0.46, X, -0.44, 8, 0.46, 0.68], [1, X + 0.03, -0.42, 12, 0.46, 0.64]]),
      thing((s) => part(s, band(s.poses.hit, 7)), [[0, X, 0.02, 0, 1.12, 0.96], [0.08, X, 0.1, 0, 1.2, 0.8], [0.2, X, 0.02, -8, 1], [0.34, X, 0.02, 7, 1], [0.48, X, 0.02, -4, 1], [0.6, X, 0.03, 8, 1], [0.74, X, 0.05, 8, 1.03, 0.94], [0.87, X, 0.03, 8, 1], [1, X, 0.05, 8, 1.03, 0.94]]),
      thing(PIECES_4.snore, [[0, X + 0.4, -0.3, 0, 0.1, 0.1, GONE], [0.5, X + 0.4, -0.3, 0, 0.1, 0.1, GONE], [0.6, X + 0.48, -0.44, -8, 0.24], [0.75, X + 0.58, -0.62, 8, 0.36], [0.76, X + 0.4, -0.3, 0, 0.1, 0.1, GONE], [0.8, X + 0.4, -0.3, 0, 0.16], [0.9, X + 0.5, -0.46, -8, 0.3], [1, X + 0.58, -0.62, 6, 0.38]]),
      ana(party(0.24, -0.66), false),
    ], (crew, s, sprite) => {
      crew.debris.breakup(band(sprite.poses.hit, 0, 7), spotAt(s, X, 0), s.w, 'shatter');
      boom(crew, { ...s, at: spotAt(s, X, -0.2) }, 'foil', 46, 'g');
      crew.debris.burst('shard', spotAt(s, X, 0), 20, 5);
    }),
  },
  // Ele copia tudo. Então ela pega o rolo de macarrão e bate: do lado de lá, o reflexo bate também.
  espelho: {
    fall: play([
      foe([['idle', 0.12, X, 0], ['idle', 0.24, X, 0], ['cast', 0.27, X, 0, 0, 1.06], ['cast', 0.3, X, 0], ['cast', 0.301, X, 0, 0, 1, 1, GONE], ['cast', 1, X, 0, 0, 1, 1, GONE]], true),
      ...([[0, 0.3, BLOWS[0]], [1, BLOWS[0], BLOWS[1]], [2, BLOWS[1], BLOWS[2]], [3, BLOWS[2], SHATTER]] as const).map(([n, from, to]) => thing((s) => part(s, glassAfter(s.poses.idle, n)), during(from, to, (k) => [k, n > 0 && k === from ? X + 0.05 : X, 0, n > 0 && k === from ? 4 + n * 2 : 0]))),
      thing((s) => part(s, hollow(s.poses.idle)), during(SHATTER, 1, (k) => [k, k < 1 ? X + 0.08 : X, 0, k < 1 ? 12 : 0])),
      ...reflected('up', [[0.31, 0.39], [0.45, BLOWS[0] - 0.02], [BLOWS[0] + 0.05, BLOWS[1] - 0.02], [BLOWS[1] + 0.05, BLOWS[2] - 0.02], [BLOWS[2] + 0.05, SHATTER - 0.03]]),
      ...reflected('cheer2', [[0.39, 0.45]]),
      ...reflected('strike', [[BLOWS[0] - 0.02, BLOWS[0] + 0.05], [BLOWS[1] - 0.02, BLOWS[1] + 0.05], [BLOWS[2] - 0.02, BLOWS[2] + 0.05], [SHATTER - 0.03, SHATTER]]),
      thing(TOOLS.pin, [[0, -0.4, -0.3, 0, 0.3, 0.3, GONE], [0.44, -0.42, -0.4, -60, 0.3, 0.3, GONE], [0.46, -0.4, -0.42, -60, 0.6], ...[...BLOWS, SHATTER].flatMap((k, i): Mid[] => [[k - 0.03, -0.44, -0.46 - i * 0.03, -80, 0.6 + i * 0.05], [k, -0.02, -0.1, 30, 0.62 + i * 0.05], ...(k === SHATTER ? [] : [[k + 0.05, -0.36, -0.38, -50, 0.6 + i * 0.05] as Mid])]), [1, -0.2, 0.1, 60, 0.7]]),
      ana([...arrive('stand', -0.62), ['up', 0.31, -0.62, FLOOR, 0, 0.85], ['cheer2', 0.39, -0.62, FLOOR - 0.06, 0, 0.85], ['up', 0.45, -0.6, FLOOR, 0, 0.85], ...BLOWS.flatMap((k) => [['strike', k - 0.02, -0.46, FLOOR, 10, 0.86], ['up', k + 0.05, -0.6, FLOOR, -4, 0.85]] as const), ['strike', SHATTER - 0.03, -0.4, FLOOR - 0.04, 14, 0.9], ['strike', 1, -0.44, FLOOR, 6, 0.86]]),
    ], (crew, s) => {
      beat(crew, s, BLOWS, (i, p) => {
        crew.debris.burst('shard', p(X - 0.1, -0.06), 8 + i * 8, 3.4 + i);
        crew.shake(2 + i);
      });
      beat(crew, s, [SHATTER], (_, p) => {
        crew.debris.burst('shard', p(X, -0.06), 60, 7);
        crew.debris.ring(p(X, -0.06), s.w * 0.9, 'c');
        crew.shake(6);
      });
    }),
    // Sobrou a moldura, e nela fica um retrato bem melhor.
    end: play([
      ana([['strike', 0, -0.44, FLOOR, 6, 0.86], ['step', 0.12, -0.2, FLOOR - 0.14, -6, 0.85], ['step', 0.22, 0.14, FLOOR, 4, 0.82], ['stand', 0.3, X, FLOOR + 0.03, 0, 0.8], ['smug', 0.4, X, FLOOR + 0.03, 0, 0.8], ['up', 0.54, X, FLOOR + 0.03, 0, 0.8], ['smug', 0.68, X, FLOOR + 0.03, 0, 0.8], ['cheer', 0.8, X, FLOOR + 0.03, 3, 0.8], ['cheer2', 0.9, X, FLOOR + 0.03, -3, 0.8], ['cheer', 1, X, FLOOR + 0.03, 3, 0.8]], false),
      thing((s) => part(s, hollow(s.poses.idle)), [[0, X, 0, 0], [0.12, X, 0, -7], [0.2, X, 0, 5], [0.28, X, 0, 0], [0.32, X, 0, 0, 1.06, 0.95], [0.38, X, 0], [1, X, 0]]),
    ], (crew, s) => {
      crew.debris.rain('shard', 30, s.ms * 0.4, 0);
      beat(crew, s, [0.42, 0.6, 0.8], (_, p) => crew.debris.burst('spark', p(X, -0.36), 10, 3));
    }),
  },
  // Pedido do dono: ela tira um novelo da bolsa, balança até ele não resistir e joga. O Gato vai buscar.
  gato: {
    fall: play([
      foe([
        ['idle', 0.12, 0.42, 0], ['idle', 0.32, 0.42, 0], ['idle', 0.36, 0.42, -0.04, 0, 0.94, 1.08],
        // A cabeça vai com o novelo, de um lado para o outro.
        ...Array.from({ length: 5 }, (_, i): FoeCue => ['idle', 0.42 + i * 0.045, 0.42 + (i % 2 === 0 ? -0.07 : 0.07), 0, i % 2 === 0 ? -11 : 11, 1]),
        // Agacha, rebola e pula.
        ['cast', 0.64, 0.4, 0.12, 0, 1.14, 0.74], ['cast', 0.68, 0.44, 0.12, 5, 1.14, 0.74], ['cast', 0.72, 0.38, 0.12, -5, 1.14, 0.74],
        ['cast', 0.76, 0.66, -0.34, -16, -0.92, 1.1], ['cast', 0.81, 0.98, 0.06, 10, -1.1, 0.84],
        ...Array.from({ length: 4 }, (_, i): FoeCue => ['cast', 0.85 + i * 0.05, 1.3 + i * 0.42, i % 2 === 0 ? -0.14 : 0.06, i % 2 === 0 ? -12 : 10, i % 2 === 0 ? -0.96 : -1.12, i % 2 === 0 ? 1.04 : 0.84]),
      ], true),
      thing(PIECES_4.bag, [[0, -0.34, 0.26, 0, 0.3, 0.3, GONE], [0.18, -0.34, 0.26, 0, 0.3, 0.3, GONE], [0.22, -0.3, 0.24, 0, 0.5], [0.25, -0.3, 0.24, -8, 0.5], [0.28, -0.3, 0.24, 8, 0.5], [0.31, -0.3, 0.24, 0, 0.56, 0.46], [0.36, -0.3, 0.24, 0, 0.5], [1, -0.3, 0.24, 0, 0.5]]),
      thing(TOOLS.yarn, [
        [0, -0.3, 0.2, 0, 0.1, 0.1, GONE], [0.3, -0.3, 0.2, 0, 0.1, 0.1, GONE], [0.31, -0.3, 0.1, 0, 0.2], [0.36, -0.2, -0.24, 60, 0.36],
        ...Array.from({ length: 5 }, (_, i): Mid => [0.42 + i * 0.045, -0.16 + (i % 2 === 0 ? -0.12 : 0.14), -0.24 + (i % 2 === 0 ? 0 : 0.03), i % 2 === 0 ? 20 : 110, 0.4]),
        [0.68, -0.52, -0.42, -40, 0.4], [0.73, 0.1, -0.7, 240, 0.4], [0.78, 0.8, -0.34, 520, 0.4], [0.82, 1.2, 0.3, 760, 0.44, 0.34], [0.87, 1.7, 0, 1_050, 0.4], [0.92, 2.2, 0.3, 1_340, 0.44, 0.34], [1, 3, 0.16, 1_700, 0.4],
      ]),
      ana([...arrive('stand', -0.62), ['ready', 0.27, -0.58, FLOOR, 4, 0.85], ['smug', 0.31, -0.6, FLOOR, 0, 0.85], ['strike', 0.37, -0.6, FLOOR, 0, 0.85], ...Array.from({ length: 5 }, (_, i) => ['strike', 0.42 + i * 0.045, -0.6, FLOOR, i % 2 === 0 ? -3 : 4, 0.85] as const), ['up', 0.67, -0.64, FLOOR, -8, 0.85], ['strike', 0.72, -0.5, FLOOR, 12, 0.88], ['smug', 0.8, -0.6, FLOOR, 0, 0.85], ['cheer', 0.9, -0.62, FLOOR - 0.06, 0, 0.85], ['smug', 1, -0.62, FLOOR, 0, 0.85]]),
    ], (crew, s) => {
      beat(crew, s, [0.31, 0.36], (_, p) => crew.debris.burst('wool', p(-0.28, 0.02), 7, 2.6));
      // O fio que o novelo vai largando pelo caminho.
      crew.debris.draw([spotAt(s, -0.36, -0.3), spotAt(s, 0.1, -0.7), spotAt(s, 0.8, -0.34), spotAt(s, 1.2, 0.3), spotAt(s, 1.7, 0.3), spotAt(s, 2.4, 0.34)], 'p', s.ms * 0.24, 1.6, s.ms * 0.7, 30);
      beat(crew, s, [0.76, 0.81, 0.9, 0.98], (i, p) => {
        crew.debris.burst('fur', p(0.5 + i * 0.4, 0.2), 6, 2.6);
        crew.debris.dust(p(0.5 + i * 0.4, 0.46), s.w * 0.5, 7);
        crew.shake(0.8);
      });
    }),
    // Volta enrolado no fio, larga o novelo no pé dela e finge que não foi ele.
    end: play([
      foe([['cast', 0, 2.4, 0.02, 0, 0.92], ...Array.from({ length: 7 }, (_, i): FoeCue => ['idle', 0.06 + i * 0.05, 2 - i * 0.28, i % 2 === 0 ? -0.12 : 0.05, i % 2 === 0 ? 9 : -9, i % 2 === 0 ? 0.88 : 1, i % 2 === 0 ? 1 : 0.84]), ['idle', 0.42, 0.3, 0.08, 0, 1, 0.84], ['idle', 0.5, 0.28, 0, 0, 0.92], ...Array.from({ length: 6 }, (_, i): FoeCue => ['hit', 0.58 + i * 0.075, 0.22 + (i % 2 === 0 ? 0 : 0.03), i % 2 === 0 ? 0.02 : 0, i % 2 === 0 ? -12 : -5, 0.94, i % 2 === 0 ? 0.88 : 0.92]), ['hit', 1, 0.22, 0.02, -10, 0.94, 0.9]]),
      thing(TOOLS.yarn, [[0, 2.2, 0.14, 0, 0.36], ...Array.from({ length: 7 }, (_, i): Mid => [0.06 + i * 0.05, 1.76 - i * 0.28, i % 2 === 0 ? 0.02 : 0.18, -i * 20, 0.36]), [0.44, -0.04, 0.3, -160, 0.4, 0.3], [0.52, -0.16, 0.26, -220, 0.36], [0.6, -0.2, 0.3, -260, 0.36], [1, -0.2, 0.3, -260, 0.36]]),
      ana([['smug', 0, -0.62, FLOOR, 0, 0.85], ['up', 0.12, -0.62, FLOOR, 0, 0.85], ['cheer', 0.34, -0.62, FLOOR - 0.08, 0, 0.85], ['smug', 0.46, -0.62, FLOOR, 0, 0.85], ...Array.from({ length: 6 }, (_, i) => ['strike', 0.56 + i * 0.075, -0.46 + (i % 2 === 0 ? 0 : 0.04), FLOOR, i % 2 === 0 ? 8 : 4, 0.85] as const), ['smug', 1, -0.5, FLOOR, 0, 0.85]], false),
    ], (crew, s) => {
      beat(crew, s, [0.1, 0.2, 0.3], (i, p) => crew.debris.dust(p(1.8 - i * 0.55, 0.46), s.w * 0.5, 7));
      beat(crew, s, [0.44], (_, p) => crew.debris.burst('wool', p(-0.1, 0.3), 12, 3));
      beat(crew, s, [0.58, 0.72, 0.86], (_, p) => crew.debris.burst('heart', p(0.2, -0.36), 6, 2.6));
    }),
  },
  // Pedido do dono: três chineladas, e cada uma tira um andar. Pás, telhado, e a casa vem abaixo.
  moinho: {
    fall: play([
      // A torre, em três andares que tremem juntos até o deles sair.
      thing((s) => part(s, band(s.poses.cast, 18)), () => [...shaken(0.12, 0.84), [0.86, 0.3, 0.04, 0, 1.16, 0.84], [0.92, 0.3, 0, -4, 0.97, 1.04], [1, 0.3, 0, 0]], true),
      thing((s) => part(s, band(s.poses.cast, 13, 18)), () => [...shaken(0.12, 0.8), [0.82, 0.34, 0, 6, 1.06, 0.9], [0.88, 0.72, -0.44, 80], [0.94, 0.98, 0.1, 160, 1.04, 0.9], [1, 1.02, 0.18, 180]], true),
      thing((s) => part(s, band(s.poses.cast, 0, 13)), () => [...shaken(0.12, 0.56), [0.58, 0.33, -0.02, 8, 1.08, 0.86], [0.65, 0.5, -0.8, 70], [0.73, 0.82, -1, 170], [0.81, 1.2, 0.02, 290, 1.06, 0.88], [0.86, 1.28, -0.12, 320], [0.92, 1.36, 0.2, 360], [1, 1.36, 0.2, 360]], true),
      thing(PROP.moinho, [[0, 0.3, -0.12, 0, 0.3, 0.3, GONE], [0.12, 0.3, -0.12, 0, 0.92], [0.34, 0.3, -0.12, 700, 0.96], [0.36, 0.33, -0.12, 740, 1.14, 0.94], [0.46, 0.2, -1, 1_300, 0.96], [0.6, 0.44, -1.9, 2_200, 0.9], [0.7, 0.44, -2.6, 2_900, 0.9], [1, 0.4, -2.8, 3_600, 0.9]]),
      thing(TOOLS.slipper, [
        [0, -0.4, -0.04, 0, 0.4, 0.4, GONE], [0.23, -0.4, -0.04, -20, 0.4], [0.28, -0.5, -0.22, -50, 0.46],
        ...hop(0.36, 0.2, -0.12, 330), ...hop(0.58, 0.18, -0.26, 1_050), ...hop(0.82, 0.16, 0.1, 1_770),
      ]),
      ana([
        ...arrive('ready'),
        ...[0.28, 0.5, 0.74].flatMap((at, i): HeroCue[] => [['up', at - 0.01, -0.68, FLOOR, -10 - i * 2, 0.85], ['strike', at + 0.04, -0.52, FLOOR - 0.03, 12, 0.9], ['smug', at + 0.12, -0.62, FLOOR, 0, 0.85]]),
        ['smug', 1, -0.62, FLOOR, 0, 0.85],
      ]),
    ], (crew, s) => {
      crew.debris.gust('gust', 1, 20, s.ms * 0.2, s.ms * 0.12);
      beat(crew, s, [0.36, 0.58, 0.82], (i, p) => {
        const hit = p(0.3, [-0.12, -0.26, 0.1][i]!);
        crew.debris.burst('blade', hit, 12 + i * 5, 5 + i);
        crew.debris.burst('crumb', hit, 10 + i * 8, 5);
        crew.debris.ring(hit, s.w * (0.5 + i * 0.15), 'r');
        crew.shake(2.4 + i * 1.4);
      });
      beat(crew, s, [0.81, 0.94], (i, p) => crew.debris.dust(p(i === 0 ? 1.2 : 1, 0.46), s.w * 0.7, 12));
    }),
    // Os andares caem um em cima do outro, fora de ordem, e a pá desce devagar para fazer de chapéu.
    end: play([
      thing((s) => part(s, band(s.poses.cast, 18)), [[0, 0.3, 0], [0.2, 0.3, 0], [0.26, 0.3, 0.05, 0, 1.12, 0.84], [0.32, 0.3, 0], [0.56, 0.3, 0.02, 0, 1.05, 0.94], [0.62, 0.3, 0], [1, 0.3, 0]]),
      thing((s) => part(s, band(s.poses.cast, 0, 13)), [[0, 1.36, 0.2, 0], [0.08, 1.2, -0.3, -40], [0.16, 0.7, -0.8, -130], [0.26, 0.3, -0.03, -180, 1.1, 0.86], [0.32, 0.3, -0.05, -180], [1, 0.3, -0.05, -180]]),
      thing((s) => part(s, band(s.poses.hit, 13, 18)), [[0, 1.02, 0.18, 180], [0.3, 1.02, 0.18, 180], [0.38, 0.9, -0.5, 260], [0.46, 0.5, -1, 330], [0.56, 0.3, -0.5, 366, 1.1, 0.86], [0.62, 0.3, -0.53, 356], [0.7, 0.3, -0.53, 362], [1, 0.3, -0.53, 360]]),
      thing(PROP.moinho, [[0, 0.5, -2.8, 0, 0.8], [0.3, 0.1, -2, 400, 0.8, 0.5], [0.55, 0.5, -1.4, 800, 0.8, 0.5], [0.76, 0.3, -0.92, 1_100, 0.8, 0.4], [0.82, 0.3, -0.84, 1_170, 0.86, 0.3], [1, 0.3, -0.86, 1_290, 0.8, 0.36]]),
      ana(party(0.1), false),
    ], (crew, s) => {
      beat(crew, s, [0.26, 0.56], (i, p) => {
        crew.debris.dust(p(0.3, 0.46), s.w, 18);
        crew.debris.burst('crumb', p(0.3, i === 0 ? 0.1 : -0.3), 12, 4);
        crew.shake(3 - i);
      });
      beat(crew, s, [0.82], (_, p) => crew.debris.burst('spark', p(0.3, -0.8), 9, 3));
    }),
  },
};

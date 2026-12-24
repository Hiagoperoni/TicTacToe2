/**
 * O objeto que cada chefe traz para o golpe e o caminho dele (SPEC-027 §2.5). O objeto entra
 * pelo retrato, age no alvo e sai; os pedaços caem nos mesmos instantes (`drops`).
 */

import type { EnemyId } from '@ttt/shared/contracts';
import { ENEMY_SPRITES } from '../../characters/enemies';
import type { Sprite } from '../../characters/types';
import { ENVELOPE } from '../../items/envelope';
import { ITEM_ART } from '../../items/ItemIcon';
import { item } from '../../items/item';
import type { Point } from './debris';

const ball = item('asSkn', [
  '................',
  '.....kkkkk......',
  '...kkaaaaakk....',
  '..kaaaSaaaask...',
  '..kaaSaanaaask..',
  '.kaaaSaanaSaask.',
  '.kanaaaaSSaaask.',
  '.kaanaaSaaaaSSk.',
  '.kaaaSSaaannask.',
  '.kaSSaaanaaaask.',
  '..kaaaaaSaaassk.',
  '..ksaaaSaaaask..',
  '...kssSaaassk...',
  '....kkssssskk...',
  '......kkkkk.....',
  '................',
]);

const blades = item('kryRGBo', [
  '.kkkk.....kkkk..',
  'krrrrk...kyyyk..',
  'krrrrrk.kyyyGk..',
  'kRrrrrk.kyyGGk..',
  '.kRRrrrkyyGGk...',
  '..kkRRrkyGGk....',
  '....kkkBkkkk.kk.',
  '......kBoBkkkrk.',
  '.kkkkkkBBkrrrrrk',
  'kyyyGGkkkrrrrrRk',
  'kyyyyGk.krrrrRk.',
  'kGyyyk...kRrrRk.',
  '.kGyyk...kRRRRk.',
  '..kGGk....kkkk..',
  '...kkk..........',
  '................',
]);

const clock = item('kwrsgGn', [
  '..kkk....kkk....',
  '.kgggk..kgggk...',
  '.kggkkkkkkggk...',
  '..kkwwwwwwkk....',
  '..kwwwnnwwwwk...',
  '.kwwwwnwwwwwwk..',
  '.kwwwwnwwwwwwk..',
  '.kwnwwnwwwwnwk..',
  '.kwwwwrrrrwwwk..',
  '.kwwwwwwwwwwsk..',
  '.kwwwwwwwwwwsk..',
  '..kwwwnnwwwsk...',
  '..kkswwwwsskk...',
  '..kGkkkkkkkGk...',
  '.kGk......kGk...',
  '..k........k....',
]);

const mirror = item('kgGcCwy', [
  '....kkkkkkkk....',
  '..kkggggggggkk..',
  '.kggyggggggGGgk.',
  '.kgGcccccccwGgk.',
  'kggcccccccwccGgk',
  'kggccccccwcccGgk',
  'kggcccccwcccCGgk',
  'kggccccwcccCCGgk',
  'kggcccwcccCCCGgk',
  'kggccwcccCCCCGgk',
  'kggcwcccCCCCCGgk',
  '.kgGcccCCCCCGgk.',
  '.kgGGCCCCCCGGgk.',
  '..kkGGGGGGGGkk..',
  '....kkkkkkkk....',
  '................',
]);

const pen = item('krRwsp', [
  '............kk..',
  '...........krrk.',
  '..........krrRrk',
  '.........krprRk.',
  '........krprRk..',
  '.......krprRk...',
  '......krprRk....',
  '.....krprRk.....',
  '....kwprRk......',
  '....kwwRk.......',
  '...kswwk........',
  '...kssk.........',
  '..krkk..........',
  '..kk............',
  '.r..............',
  '................',
]);

type Any = Sprite<'item'>;
/** A Traça vai ela mesma. */
const moth: Any = { palette: ENEMY_SPRITES.traca.palette, poses: { item: ENEMY_SPRITES.traca.poses.idle } };

export const PROP: Readonly<Record<EnemyId, Any>> = {
  aprendiz: ball,
  moinho: blades,
  agiota: ITEM_ART.cofrinho,
  apressado: clock,
  espelho: mirror,
  traca: moth,
  carteiro: ENVELOPE,
  professora: pen,
  autor: ITEM_ART.borracha,
};

interface Path {
  readonly home: Point;
  readonly to: Point;
  /** Lado do alvo. */
  readonly size: number;
}

export interface Act {
  readonly frames: Keyframe[];
  /** Em que momento (0 a 1) caem pedaços do objeto. */
  readonly drops: readonly number[];
  /** Tamanho do objeto em relação ao alvo. */
  readonly scale: number;
  /** Quem está em cena não cobre o alvo o tempo todo. */
  readonly thud?: number;
}

const pose = ({ x, y }: Point, scale: number, turn = 0, sx = 1): string => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}deg) scale(${scale * sx}, ${scale})`;
const mix = (a: Point, b: Point, k: number, up = 0): Point => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - up });
const off = ({ x, y }: Point, dx: number, dy: number): Point => ({ x: x + dx, y: y + dy });

export const ACTS: Readonly<Record<EnemyId, (p: Path) => Act>> = {
  // Atira uma bola de papel, que quica no quadrante e some.
  aprendiz: ({ home, to, size }) => ({
    scale: 0.55,
    drops: [0.52, 0.76],
    thud: 0.52,
    frames: [
      { offset: 0, transform: pose(home, 0.4), easing: 'ease-out' },
      { offset: 0.28, transform: pose(mix(home, to, 0.5, 60), 1, 260), easing: 'ease-in' },
      { offset: 0.52, transform: pose(to, 1.15, 520, 1.25), easing: 'ease-out' },
      { offset: 0.64, transform: pose(off(to, size * 0.16, -size * 0.3), 0.95, 640), easing: 'ease-in' },
      { offset: 0.76, transform: pose(off(to, size * 0.28, size * 0.1), 0.9, 760) },
      { offset: 1, opacity: 0, transform: pose(off(to, size * 0.6, size * 0.2), 0.5, 980) },
    ],
  }),
  // As pás crescem sobre o alvo e giram cada vez mais rápido.
  moinho: ({ home, to }) => ({
    scale: 1.05,
    drops: [0.45, 0.6, 0.75, 0.9],
    frames: [
      { offset: 0, transform: pose(home, 0.3), easing: 'ease-out' },
      { offset: 0.3, transform: pose(to, 1, 120), easing: 'ease-in' },
      { offset: 0.88, transform: pose(to, 1.08, 1_200) },
      { offset: 1, opacity: 0, transform: pose(to, 1.35, 1_440) },
    ],
  }),
  // O cofre se abre no jogador e puxa as moedas.
  agiota: ({ home, to }) => ({
    scale: 0.6,
    drops: [],
    frames: [
      { offset: 0, transform: pose(home, 0.4), easing: 'ease-out' },
      { offset: 0.25, transform: pose(home, 1.2, -12) },
      { offset: 0.4, transform: pose(home, 1.1, 12) },
      { offset: 0.55, transform: pose(home, 1.25, -12) },
      { offset: 0.7, transform: pose(home, 1.15, 12) },
      { offset: 0.85, transform: pose(mix(home, to, 0.02), 1.35) },
      { offset: 1, opacity: 0, transform: pose(home, 0.5) },
    ],
  }),
  // O despertador cai no meio do tabuleiro e toca.
  apressado: ({ home, to }) => ({
    scale: 0.6,
    drops: [0.34, 0.5, 0.66, 0.8],
    thud: 0.32,
    frames: [
      { offset: 0, transform: pose(home, 0.4), easing: 'ease-in' },
      { offset: 0.32, transform: pose(to, 1.2, 0, 1.2) },
      ...[0.4, 0.48, 0.56, 0.64, 0.72, 0.8].map((offset, i) => ({ offset, transform: pose(off(to, i % 2 === 0 ? 6 : -6, -4), 1.1, i % 2 === 0 ? 16 : -16) })),
      { offset: 1, opacity: 0, transform: pose(off(to, 260, 0), 0.9, 30) },
    ],
  }),
  // O espelho cobre o alvo, reflete e parte.
  espelho: ({ home, to }) => ({
    scale: 1.1,
    drops: [0.94],
    thud: 0.36,
    frames: [
      { offset: 0, transform: pose(home, 0.3, 0, -1), easing: 'ease-out' },
      { offset: 0.36, transform: pose(to, 1) },
      { offset: 0.6, transform: pose(to, 1, 0, 1), filter: 'brightness(1)' },
      { offset: 0.68, transform: pose(to, 1.05, 0, 1), filter: 'brightness(1.8)' },
      { offset: 0.8, transform: pose(to, 1, 3), filter: 'brightness(1)' },
      { offset: 0.93, opacity: 1, transform: pose(to, 1.06, -3) },
      { offset: 0.94, opacity: 0, transform: pose(to, 1.06, -3) },
      { offset: 1, opacity: 0, transform: pose(to, 1.06) },
    ],
  }),
  // Voa torta, pousa na peça e morde três vezes.
  traca: ({ home, to, size }) => ({
    scale: 1.5,
    drops: [0.56, 0.68, 0.8],
    frames: [
      { offset: 0, transform: pose(home, 0.6), easing: 'ease-in-out' },
      { offset: 0.16, transform: pose(mix(home, to, 0.35, 34), 0.95, -20), easing: 'ease-in-out' },
      { offset: 0.32, transform: pose(mix(home, to, 0.7, -16), 0.95, 18), easing: 'ease-in-out' },
      { offset: 0.48, transform: pose(off(to, 0, -size * 0.35), 1) },
      { offset: 0.56, transform: pose(to, 1.05, -10, 1.15) },
      { offset: 0.62, transform: pose(off(to, 0, -size * 0.35), 1, 6) },
      { offset: 0.68, transform: pose(to, 1.05, 10, 1.15) },
      { offset: 0.74, transform: pose(off(to, 0, -size * 0.35), 1, -6) },
      { offset: 0.8, transform: pose(to, 1.1, 0, 1.2), easing: 'ease-in' },
      { offset: 1, opacity: 0, transform: pose(off(to, size * 2, -size * 3), 0.8, 24) },
    ],
  }),
  // O envelope vem planando e carimba o quadrante.
  carteiro: ({ home, to }) => ({
    scale: 0.7,
    drops: [0.82],
    thud: 0.82,
    frames: [
      { offset: 0, transform: pose(home, 0.4), easing: 'ease-in-out' },
      { offset: 0.3, transform: pose(mix(home, to, 0.4, 30), 1, -22), easing: 'ease-in-out' },
      { offset: 0.56, transform: pose(off(to, 0, -70), 1.5, 14), easing: 'ease-in' },
      { offset: 0.82, transform: pose(to, 1, -6, 1.18) },
      { offset: 0.92, transform: pose(to, 1, -6) },
      { offset: 1, opacity: 0, transform: pose(to, 0.9, -6) },
    ],
  }),
  // A caneta risca o quadrante de fora a fora.
  professora: ({ home, to, size }) => ({
    scale: 0.7,
    drops: [0.3, 0.45, 0.6],
    frames: [
      { offset: 0, transform: pose(home, 0.5), easing: 'ease-in' },
      { offset: 0.25, transform: pose(off(to, -size * 0.2, 0), 1) },
      { offset: 0.65, transform: pose(off(to, size * 0.7, -size * 0.6), 1) },
      { offset: 1, opacity: 0, transform: pose(home, 0.5) },
    ],
  }),
  // A borracha esfrega de um lado a outro até sumir com tudo.
  autor: ({ home, to, size }) => ({
    scale: 0.8,
    drops: [0.3, 0.42, 0.54, 0.66, 0.78, 0.9],
    frames: [
      { offset: 0, transform: pose(home, 0.4), easing: 'ease-out' },
      { offset: 0.2, transform: pose(off(to, -size * 0.3, -size * 0.3), 1) },
      ...[0.32, 0.44, 0.56, 0.68, 0.8, 0.9].map((offset, i) => ({ offset, transform: pose(off(to, size * (i % 2 === 0 ? 0.34 : -0.34), size * (-0.3 + i * 0.12)), 1, i % 2 === 0 ? 8 : -8) })),
      { offset: 1, opacity: 0, transform: pose(off(to, 0, size * 0.6), 0.8) },
    ],
  }),
};

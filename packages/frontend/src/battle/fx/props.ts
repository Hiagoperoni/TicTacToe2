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
  /** Tamanho do chefe no palco. */
  readonly star: number;
}

export interface Act {
  readonly frames: Keyframe[];
  /** Em que momento (0 a 1) caem pedaços do objeto. */
  readonly drops: readonly number[];
  /** Tamanho do objeto em relação ao alvo. */
  readonly scale: number;
  /** Largura certa, quando o objeto acompanha o chefe e não o alvo. */
  readonly width?: number;
  /** Quem está em cena não cobre o alvo o tempo todo. */
  readonly thud?: number;
}

export const pose = ({ x, y }: Point, scale: number, turn = 0, sx = 1): string => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}deg) scale(${scale * sx}, ${scale})`;
export const mix = (a: Point, b: Point, k: number, up = 0): Point => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - up });
export const off = ({ x, y }: Point, dx: number, dy: number): Point => ({ x: x + dx, y: y + dy });

export const ACTS: Readonly<Record<EnemyId, (p: Path) => Act>> = {
  // Tropeça, cai em cima do quadrante, e o rascunho amassado salta de baixo dele.
  aprendiz: ({ to, size }) => ({
    scale: 0.5,
    drops: [0.7, 0.86],
    frames: [
      { offset: 0, opacity: 0, transform: pose(to, 0.3) },
      { offset: 0.69, opacity: 0, transform: pose(to, 0.3) },
      { offset: 0.7, transform: pose(to, 0.8), easing: 'ease-out' },
      { offset: 0.8, transform: pose(off(to, size * 0.3, -size * 0.7), 1.1, 260), easing: 'ease-in' },
      { offset: 0.9, transform: pose(off(to, size * 0.55, size * 0.1), 1, 420, 1.2) },
      { offset: 1, opacity: 0, transform: pose(off(to, size * 0.9, 0), 0.7, 560) },
    ],
  }),
  // As pás giram no eixo do moinho, cada vez mais rápido.
  moinho: ({ home, star }) => {
    const hub = off(home, 0, -star * 0.11);
    return {
      scale: 1,
      width: star * 1.05,
      drops: [],
      frames: [
        { offset: 0, transform: pose(hub, 0.5, 0), easing: 'cubic-bezier(0.6, 0, 0.9, 0.7)' },
        { offset: 0.9, transform: pose(hub, 1.1, 2_160) },
        { offset: 1, opacity: 0, transform: pose(hub, 0.3, 2_300) },
      ],
    };
  },
  // O cofre fica ao lado dele e engorda a cada moeda.
  agiota: ({ home, to, star }) => {
    const spot = off(home, (to.x < home.x ? -1 : 1) * star * 0.62, star * 0.24);
    return {
      scale: 1,
      width: star * 0.62,
      drops: [],
      thud: 0.92,
      frames: [
        { offset: 0, transform: pose(off(spot, 0, -40), 0.4), easing: 'ease-in' },
        ...[0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].flatMap((offset, i) => [
          { offset, transform: pose(spot, 0.7 + i * 0.09, i % 2 === 0 ? -9 : 9, 1.14) },
          { offset: offset + 0.05, transform: pose(off(spot, 0, -6), 0.72 + i * 0.09, 0) },
        ]),
        { offset: 0.95, transform: pose(spot, 1.45) },
        { offset: 1, opacity: 0, transform: pose(home, 0.5) },
      ],
    };
  },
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

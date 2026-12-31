/** O caminho do objeto de cada chefe da SPEC-039, do retrato ao alvo. */

import type { EnemyId } from '@ttt/shared/contracts';
import { mix, off, pose, type Act, type Path } from './place';
import { PIECES_3 } from './set-pieces-3';

export type Rookie = Extract<EnemyId, 'ioio' | 'meia' | 'chiclete' | 'sombra' | 'ferro'>;

export const PROP_3 = { ioio: PIECES_3.yoyo, meia: PIECES_3.peg, chiclete: PIECES_3.wad, sombra: PIECES_3.claw, ferro: PIECES_3.press } as const;

const gone = (offset: number, transform: string): Keyframe => ({ offset, opacity: 0, transform });

export const ACTS_3: Readonly<Record<Rookie, (p: Path) => Act>> = {
  // Desce, "dorme" girando rente às peças, sobe, e na segunda descida puxa todo mundo para o fundo.
  ioio: ({ to, size }) => {
    const top = off(to, 0, -size * 1.7);
    return {
      scale: 0.92,
      drops: [0.3, 0.78],
      thud: 0.78,
      frames: [
        { offset: 0, transform: pose(off(top, 0, -size), 0.7), easing: 'ease-in' },
        { offset: 0.3, transform: pose(off(to, 0, size * 0.06), 0.95, 0, 1.12) },
        ...[0.36, 0.42, 0.48].map((offset, i) => ({ offset, transform: pose(off(to, i % 2 === 0 ? size * 0.05 : -size * 0.05, 0), 0.95, i % 2 === 0 ? 7 : -7) })),
        { offset: 0.58, transform: pose(top, 0.82, 0), easing: 'ease-in' },
        { offset: 0.64, transform: pose(off(top, 0, -size * 0.12), 0.8), easing: 'cubic-bezier(0.7, 0, 1, 0.5)' },
        { offset: 0.78, transform: pose(off(to, 0, size * 0.2), 1.1, 0, 1.26) },
        { offset: 0.84, transform: pose(off(to, 0, size * 0.08), 1, 0, 0.94), easing: 'ease-in' },
        { offset: 1, transform: pose(off(top, 0, -size * 2), 0.7) },
      ],
    };
  },
  // O prendedor corre no varal, belisca de um lado e do outro, e fecha com um estalo.
  meia: ({ to, size }) => ({
    scale: 0.34,
    drops: [0.34, 0.56, 0.8],
    thud: 0.8,
    frames: [
      { offset: 0, transform: pose(off(to, -size * 0.9, -size * 0.6), 0.6, -30), easing: 'ease-in-out' },
      { offset: 0.28, transform: pose(off(to, -size * 0.34, -size * 0.34), 1, 8), easing: 'ease-in' },
      { offset: 0.34, transform: pose(off(to, -size * 0.34, -size * 0.22), 1.1, 0, 1.2), easing: 'ease-in-out' },
      { offset: 0.45, transform: pose(off(to, 0, -size * 0.46), 1, -14), easing: 'ease-in' },
      { offset: 0.56, transform: pose(off(to, size * 0.34, -size * 0.22), 1.1, 0, 1.2), easing: 'ease-in-out' },
      { offset: 0.68, transform: pose(off(to, 0, -size * 0.5), 1.2, 180), easing: 'ease-in' },
      { offset: 0.8, transform: pose(to, 1.4, 360, 1.24) },
      { offset: 0.9, transform: pose(to, 1.2, 352) },
      gone(1, pose(off(to, 0, size * 0.3), 0.8, 360)),
    ],
  }),
  // Vem quicando, amassa na casa escolhida e estica quando ele puxa de volta: um pedaço fica.
  chiclete: ({ home, to, size }) => ({
    scale: 0.5,
    drops: [0.42, 0.74],
    thud: 0.42,
    frames: [
      { offset: 0, transform: pose(home, 0.3), easing: 'ease-out' },
      { offset: 0.2, transform: pose(mix(home, to, 0.5, size * 0.9), 0.9, 160), easing: 'ease-in' },
      { offset: 0.42, transform: pose(to, 0.9, 360, 1.7) },
      { offset: 0.48, transform: pose(to, 1.05, 360, 0.94) },
      { offset: 0.62, transform: pose(mix(to, home, 0.12, size * 0.1), 1, 366, 1.5), easing: 'ease-in' },
      { offset: 0.72, transform: pose(mix(to, home, 0.22, size * 0.14), 0.9, 370, 2) },
      { offset: 0.76, transform: pose(to, 1.06, 360, 0.8) },
      { offset: 0.86, transform: pose(to, 0.96, 360, 1.1) },
      gone(1, pose(to, 0.5, 360, 1.2)),
    ],
  }),
  // A mão cresce no papel, passa por cima da peça e se fecha.
  sombra: ({ home, to, size }) => ({
    scale: 1.15,
    drops: [0.8],
    frames: [
      gone(0, pose(home, 0.3, 0)),
      { offset: 0.14, opacity: 0.5, transform: pose(mix(home, to, 0.3), 0.7, -10), easing: 'ease-in-out' },
      { offset: 0.36, opacity: 0.8, transform: pose(off(to, -size * 0.3, -size * 0.12), 1.1, 14), easing: 'ease-in-out' },
      { offset: 0.56, opacity: 0.9, transform: pose(off(to, size * 0.22, -size * 0.2), 1.3, -12), easing: 'ease-in' },
      { offset: 0.7, opacity: 1, transform: pose(off(to, 0, -size * 0.3), 1.44, 0), easing: 'ease-in' },
      { offset: 0.8, opacity: 1, transform: pose(to, 0.8, 0, 1.2) },
      { offset: 0.9, opacity: 0.9, transform: pose(to, 0.6, 10, 0.8) },
      gone(1, pose(to, 0.2, 40)),
    ],
  }),
  // Três passadas de lado a lado, sem pressa, como quem passa lençol.
  ferro: ({ to, size }) => ({
    scale: 0.52,
    drops: [],
    thud: 0.12,
    frames: [
      { offset: 0, transform: pose(off(to, -size * 0.4, -size), 1.2, 90), easing: 'ease-in' },
      { offset: 0.12, transform: pose(off(to, -size * 0.4, -size * 0.32), 1, 90, 1.1), easing: 'ease-in-out' },
      { offset: 0.34, transform: pose(off(to, size * 0.4, -size * 0.32), 1, 90), easing: 'ease-in-out' },
      { offset: 0.4, transform: pose(off(to, size * 0.4, 0), 1, 270), easing: 'ease-in-out' },
      { offset: 0.6, transform: pose(off(to, -size * 0.4, 0), 1, 270), easing: 'ease-in-out' },
      { offset: 0.66, transform: pose(off(to, -size * 0.4, size * 0.32), 1, 90), easing: 'ease-in-out' },
      { offset: 0.88, transform: pose(off(to, size * 0.4, size * 0.32), 1, 90) },
      gone(1, pose(off(to, size * 1.2, size * 0.1), 1.1, 60)),
    ],
  }),
};

/** O caminho do objeto de cada chefe novo (SPEC-030 §2.4), do retrato ao alvo. */

import type { EnemyId } from '@ttt/shared/contracts';
import { off, pose, type Act, type Path } from './place';
import { PIECES_2 } from './set-pieces-2';

export type Newcomer = Extract<EnemyId, 'gato' | 'panela' | 'diario' | 'branco' | 'trofeu' | 'bicho'>;

export const PROP_2 = {
  gato: PIECES_2.paw,
  panela: PIECES_2.cooker,
  diario: PIECES_2.padlock,
  branco: PIECES_2.sheet,
  trofeu: PIECES_2.cloth,
  bicho: PIECES_2.bandaid,
} as const;

const shut = (offset: number, transform: string): Keyframe => ({ offset, opacity: 0, transform });

export const ACTS_2: Readonly<Record<Newcomer, (p: Path) => Act>> = {
  // Desce do alto, cutuca duas vezes olhando para você e, na terceira, empurra.
  gato: ({ to, size }) => {
    const up = off(to, 0, -size * 2.6);
    const near = off(to, 0, -size * 1.05);
    return {
      scale: 2.1,
      drops: [0.34, 0.5, 0.78],
      frames: [
        { offset: 0, transform: pose(off(up, 0, -size * 3), 1), easing: 'ease-out' },
        { offset: 0.2, transform: pose(up, 1, -4) },
        { offset: 0.28, transform: pose(off(up, 0, size * 0.3), 1, 5), easing: 'ease-in' },
        { offset: 0.34, transform: pose(near, 1, 0, 1.1) },
        { offset: 0.4, transform: pose(off(up, 0, size * 0.4), 1, -6), easing: 'ease-in' },
        { offset: 0.5, transform: pose(near, 1, 3, 1.1) },
        { offset: 0.58, transform: pose(off(up, 0, size * 0.2), 1, -3) },
        { offset: 0.7, transform: pose(off(up, 0, 0), 1, 3), easing: 'ease-in' },
        { offset: 0.78, transform: pose(near, 1.06, -8, 1.16) },
        { offset: 0.88, transform: pose(off(near, size * 0.8, 0), 1.06, -26), easing: 'ease-in' },
        { offset: 1, transform: pose(off(up, size * 0.6, -size * 4), 1, -10) },
      ],
    };
  },
  // Cai no quadrante, treme cada vez mais, incha e estoura.
  panela: ({ home, to, size }) => ({
    scale: 0.86,
    drops: [0.4, 0.55, 0.7],
    thud: 0.2,
    frames: [
      { offset: 0, transform: pose(home, 0.4), easing: 'ease-out' },
      { offset: 0.1, transform: pose(off(to, 0, -size * 1.4), 0.9, 200), easing: 'ease-in' },
      { offset: 0.2, transform: pose(to, 1, 360, 1.24) },
      { offset: 0.26, transform: pose(off(to, 0, -size * 0.12), 0.98, 360, 0.92) },
      { offset: 0.32, transform: pose(to, 1, 360) },
      ...Array.from({ length: 14 }, (_, i) => ({ offset: 0.36 + i * 0.036, transform: pose(off(to, (i % 2 === 0 ? 1 : -1) * (1 + i * 0.4), 0), 1 + i * 0.024, 360 + (i % 2 === 0 ? 1 : -1) * (2 + i * 0.7)), filter: `brightness(${1 + i * 0.05}) sepia(${i * 0.05})` })),
      { offset: 0.88, transform: pose(to, 1.62, 360), filter: 'brightness(2.6) sepia(0.3)' },
      { ...shut(0.9, pose(to, 1.9, 360)), filter: 'brightness(3) sepia(0)' },
      { ...shut(1, pose(to, 1.9, 360)), filter: 'brightness(3) sepia(0)' },
    ],
  }),
  // Desce aberto, balança e fecha com um tranco.
  diario: ({ to, size }) => ({
    scale: 0.62,
    drops: [0.62],
    thud: 0.62,
    frames: [
      shut(0, pose(off(to, 0, -size * 2), 1.6)),
      { offset: 0.3, transform: pose(off(to, 0, -size * 1.2), 1.7, -14), easing: 'ease-in-out' },
      { offset: 0.46, transform: pose(off(to, 0, -size * 0.8), 1.6, 12), easing: 'ease-in' },
      { offset: 0.62, transform: pose(to, 1.1, 0, 1.3) },
      { offset: 0.7, transform: pose(off(to, 0, -size * 0.08), 1.15, -7) },
      { offset: 0.78, transform: pose(to, 1.08, 6) },
      { offset: 0.86, transform: pose(to, 1.05, -3) },
      { offset: 1, transform: pose(to, 1, 0) },
    ],
  }),
  // A folha em branco plana e assenta por cima de tudo.
  branco: ({ home, to, size }) => ({
    scale: 1.08,
    drops: [0.8],
    thud: 0.8,
    frames: [
      { offset: 0, transform: pose(home, 0.3), easing: 'ease-in-out' },
      { offset: 0.2, transform: pose(off(to, -size * 0.5, -size * 1.3), 0.9, -18), easing: 'ease-in-out' },
      { offset: 0.38, transform: pose(off(to, size * 0.45, -size * 0.95), 0.94, 16), easing: 'ease-in-out' },
      { offset: 0.55, transform: pose(off(to, -size * 0.3, -size * 0.55), 0.98, -10), easing: 'ease-in-out' },
      { offset: 0.7, transform: pose(off(to, size * 0.12, -size * 0.2), 1, 5), easing: 'ease-in' },
      { offset: 0.8, transform: pose(to, 1, 0, 1.05) },
      { offset: 1, transform: pose(to, 1, 0) },
    ],
  }),
  // Ele mesmo se lustra, de alto a baixo, com muito gosto.
  trofeu: ({ home, star }) => ({
    scale: 1,
    width: star * 0.5,
    drops: [],
    frames: [
      { offset: 0, transform: pose(off(home, star * 0.6, -star * 0.6), 0.5, 40) },
      ...Array.from({ length: 11 }, (_, i) => ({ offset: 0.1 + i * 0.066, transform: pose(off(home, (i % 2 === 0 ? -0.3 : 0.3) * star, (-0.34 + i * 0.06) * star), 1, i % 2 === 0 ? -18 : 18, i % 2 === 0 ? 1.1 : 0.9) })),
      { offset: 0.86, transform: pose(off(home, star * 0.8, -star * 0.3), 0.9, 70) },
      shut(1, pose(off(home, star * 1.2, star * 0.4), 0.7, 160)),
    ],
  }),
  // "Não valeu!": bate o pé e gruda um esparadrapo onde doeu.
  bicho: ({ home, star }) => ({
    scale: 1,
    width: star * 0.46,
    drops: [],
    thud: 0.72,
    frames: [
      shut(0, pose(off(home, star * 0.9, -star * 0.9), 0.6, 80)),
      shut(0.42, pose(off(home, star * 0.9, -star * 0.9), 0.6, 80)),
      { offset: 0.5, transform: pose(off(home, star * 0.7, -star * 0.6), 1.5, 40), easing: 'ease-in' },
      { offset: 0.72, transform: pose(off(home, star * 0.06, star * 0.2), 1, -8, 1.3) },
      { offset: 0.78, transform: pose(off(home, star * 0.06, star * 0.18), 1.12, -8, 0.94) },
      { offset: 0.86, transform: pose(off(home, star * 0.06, star * 0.2), 1, -8) },
      { offset: 0.96, transform: pose(off(home, star * 0.06, star * 0.2), 1, -8) },
      shut(1, pose(off(home, star * 0.06, star * 0.2), 0.6, -8)),
    ],
  }),
};

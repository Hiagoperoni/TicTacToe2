/** Faxina da Dona Ana (SPEC-040 §2.3): pano, balde, esfregão e o que a tinta deixa no papel. */

import { Grid } from '../../characters/grid';
import { palette } from '../../characters/palette';
import type { Sprite } from '../../characters/types';

type Piece = Sprite<'item'>;
const piece = (letters: string, size: number, draw: (g: Grid) => Grid): Piece => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(size)).outline().rows } });

const cloth = (g: Grid): Grid => {
  g.disc(12, 12, 9, 7.5, 'w').rect(3, 7, 7, 5, 'w').rect(14, 13, 7, 6, 'w');
  for (const x of [6, 11, 16]) g.line(x, 6, x + 1, 18, 'c', 1);
  return g.line(4, 9, 20, 10, 'c', 1).line(4, 14, 20, 15, 'c', 1).line(5, 18, 18, 19, 's', 1).line(8, 6, 6, 11, 's', 1);
};
/** Pano de prato xadrez, limpo. */
const rag = piece('wcs', 24, cloth);
/** O mesmo pano depois: a tinta foi toda para ele, com os olhos junto. */
const inked = piece('wcsyrn', 24, (g) => cloth(g).disc(12, 12.5, 7, 5.4, 'k').disc(6, 9, 2, 1.6, 'n').disc(18, 16, 2.4, 1.6, 'k').rect(8, 10, 3, 4, 'y').rect(14, 10, 3, 4, 'y').rect(9, 12, 1, 2, 'r').rect(15, 12, 1, 2, 'r'));
/** Rastro que o pano molhado deixa na primeira passada. */
const smear = piece('nN', 24, (g) => g.line(2, 9, 21, 8, 'n', 2).line(1, 12, 22, 12, 'N', 2).line(4, 15, 19, 16, 'n', 2));
const bucket = piece('sSwrRc', 24, (g) => {
  for (let y = 0; y < 14; y++) g.rect(4 + Math.floor(y / 4), 8 + y, 16 - Math.floor(y / 4) * 2, 1, 's').rect(17 - Math.floor(y / 4), 8 + y, 3, 1, 'S');
  return g.rect(3, 7, 18, 2, 'S').rect(5, 7, 14, 1, 'c').rect(5, 13, 14, 2, 'r').rect(16, 13, 3, 2, 'R').rect(6, 10, 1, 9, 'w').line(4, 7, 8, 2, 'S', 1).line(8, 2, 15, 2, 'S', 1).line(15, 2, 19, 7, 'S', 1);
});
/** A água do balde, no ar. */
const wave = piece('cCw', 32, (g) => g.disc(20, 15, 10, 7, 'c').disc(10, 18, 9, 4.5, 'c').disc(27, 11, 4, 4, 'c').line(3, 20, 24, 21, 'C', 2).line(8, 14, 24, 9, 'w', 2).disc(5, 11, 1.6, 1.6, 'c').disc(14, 6, 1.6, 1.6, 'c').dot(25, 13, 'w'));
const mop = piece('oOwsS', 32, (g) => {
  g.line(15, 1, 15, 21, 'o', 2).line(17, 1, 17, 21, 'O', 1).rect(11, 20, 10, 3, 'S');
  for (let i = 0; i < 6; i++) g.line(11 + i * 2, 23, 7 + i * 3.4, 30, i % 2 === 0 ? 'w' : 's', 2);
  return g;
});

export const PIECES_5 = { rag, inked, smear, bucket, wave, mop } as const;

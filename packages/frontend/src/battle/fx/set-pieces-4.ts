/** Objetos das derrotas refeitas na SPEC-040: a corda do Apressado e o vidro do Espelho. */

import { Grid } from '../../characters/grid';
import { palette } from '../../characters/palette';
import type { Sprite } from '../../characters/types';
import type { Rows } from './skit';

type Piece = Sprite<'item'>;
const piece = (letters: string, size: number, draw: (g: Grid) => Grid): Piece => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(size)).outline().rows } });

/** Chave de dar corda, tipo borboleta. */
const key = piece('gGyw', 24, (g) => g.rect(11, 10, 3, 12, 'g').rect(13, 10, 1, 12, 'G').rect(9, 19, 7, 3, 'G').disc(6.5, 7, 5, 4.6, 'g').disc(17.5, 7, 5, 4.6, 'g').disc(6.5, 7, 2.2, 2, '.').disc(17.5, 7, 2.2, 2, '.').rect(4, 3, 4, 1, 'y').rect(15, 3, 4, 1, 'y').rect(11, 6, 3, 4, 'g').dot(11, 11, 'w'));
/** Mola que pulou para fora. */
const spring = piece('sSw', 24, (g) => {
  for (let i = 0; i < 5; i++) g.line(6, 20 - i * 4, 17, 18 - i * 4, 's', 2).line(17, 18 - i * 4, 6, 16 - i * 4, 'S', 2);
  return g.dot(7, 20, 'w').dot(7, 12, 'w').dot(7, 4, 'w');
});
const gear = piece('gGyB', 24, (g) => {
  for (let i = 0; i < 8; i++) g.disc(11.5 + Math.cos((i * Math.PI) / 4) * 8.4, 11.5 + Math.sin((i * Math.PI) / 4) * 8.4, 1.9, 1.9, 'g');
  return g.disc(11.5, 11.5, 7.8, 7.8, 'g').disc(12.5, 12.5, 5.6, 5.6, 'G').disc(11.5, 11.5, 5.2, 5.2, 'g').disc(11.5, 11.5, 2.4, 2.4, '.').rect(6, 6, 4, 1, 'y').rect(6, 6, 1, 4, 'y');
});
/** Ronco de despertador: finalmente. */
const snore = piece('nc', 24, (g) => g.rect(2, 13, 8, 2, 'n').line(9, 14, 3, 20, 'n', 2).rect(2, 21, 8, 2, 'n').rect(12, 2, 10, 2, 'n').line(20, 3, 13, 11, 'n', 2).rect(12, 11, 10, 2, 'n'));

/** A bolsa da Dona Ana: cabe um novelo, e cabia mais. */
const bag = piece('lLgGpw', 24, (g) => g.line(6, 10, 9, 3, 'L', 2).line(16, 10, 13, 3, 'L', 2).rect(9, 2, 6, 2, 'L').disc(11.5, 15, 9, 7, 'l').rect(3, 9, 18, 4, 'l').rect(3, 9, 18, 1, 'g').rect(4, 18, 16, 2, 'L').rect(10, 8, 4, 3, 'g').rect(12, 9, 2, 2, 'G').rect(5, 12, 2, 4, 'p').disc(15.5, 15, 1.6, 1.6, 'p').dot(15, 15, 'w'));

export const PIECES_4 = { key, spring, gear, snore, bag } as const;

/** Vidro do Espelho no desenho dele, em pontos. */
const GLASS = { x: 11.5, y: 10.5, rx: 7.4, ry: 6.6 } as const;
/** Rachaduras a partir da pancada, na ordem em que aparecem. */
const CRACKS: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [[10, 10, 5, 6], [10, 10, 14, 5], [10, 10, 8, 15]],
  [[10, 10, 17, 12], [10, 10, 4, 12], [14, 5, 17, 6], [8, 15, 13, 16]],
  [[5, 6, 9, 5], [13, 8, 15, 14], [6, 12, 8, 8], [15, 14, 11, 15]],
];
const inGlass = (x: number, y: number): boolean => ((x - GLASS.x) / GLASS.rx) ** 2 + ((y - GLASS.y) / GLASS.ry) ** 2 <= 1;

/** O Espelho sem o rosto (`blows` 0) ou com 1 a 3 pancadas; com 3, já caíram lascas. */
export function glassAfter(rows: Rows, blows: number): Rows {
  const g = new Grid(rows.length);
  g.put(rows, 0, 0);
  rows.forEach((row, y) => Array.from(row).forEach((_, x) => inGlass(x, y) && g.dot(x, y, (x + y) % 11 === 0 ? 'w' : x - y > 3 ? 'c' : 'C')));
  CRACKS.slice(0, blows).flat().forEach(([x0, y0, x1, y1]) => void g.line(x0, y0, x1, y1, 'k', 1).dot(x1 + 1, y1, 'w'));
  if (blows > 2) for (const [x, y, r] of [[7, 7, 2.4], [14, 12, 2.8], [10, 15, 1.8]] as const) g.disc(x, y, r, r, '.');
  return g.rows;
}
/** Só a moldura. */
export const hollow = (rows: Rows): Rows => rows.map((row, y) => Array.from(row, (letter, x) => (inGlass(x, y) ? '.' : letter)).join(''));

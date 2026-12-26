/** Desenhos do menu de entrada em 16×16: cada porta tem a sua figura. */

import { Grid } from '../characters/grid';
import { palette } from '../characters/palette';
import type { ItemSprite } from './item';

const art = (letters: string, draw: (g: Grid) => void): ItemSprite => {
  const g = new Grid(16);
  draw(g);
  return { palette: palette(letters), poses: { item: g.rows } };
};
const cross = (g: Grid, x: number, y: number, size: number, letter: string): Grid => g.line(x, y, x + size, y + size, letter, 2).line(x + size, y, x, y + size, letter, 2);

export const MENU_ART = {
  /** O "#" com X e O. */
  classic: art('knRa', (g) => cross(g.rect(0, 0, 16, 16, 'a').rect(7, 1, 2, 14, 'k').rect(1, 7, 14, 2, 'k'), 1, 1, 4, 'n').frame(10, 10, 5, 5, 'R').frame(1, 10, 5, 5, 'R').rect(10, 1, 5, 5, 'n')),
  /** Folhinha com o dia marcado. */
  daily: art('krRwsg', (g) => {
    g.rect(1, 2, 14, 13, 'k').rect(2, 6, 12, 8, 'w').rect(2, 3, 12, 3, 'r').rect(2, 5, 12, 1, 'R').rect(4, 0, 2, 4, 's').rect(10, 0, 2, 4, 's');
    for (let y = 7; y < 13; y += 3) for (let x = 3; x < 13; x += 4) g.rect(x, y, 2, 2, 's');
    g.rect(6, 9, 5, 5, 'g');
  }),
  /** Dois peões frente a frente. */
  online: art('knNRpc', (g) => {
    for (const [x, main, light] of [[1, 'n', 'c'], [9, 'R', 'p']] as const) g.rect(x + 1, 3, 4, 4, main).rect(x + 1, 3, 2, 1, light).rect(x + 2, 7, 2, 2, main).rect(x, 9, 6, 5, main).rect(x, 9, 6, 1, light).rect(x - 1, 14, 8, 1, 'k');
  }),
  /** Peça de quebra-cabeça. */
  puzzles: art('keEg', (g) => g.rect(2, 5, 10, 10, 'k').rect(3, 6, 8, 8, 'e').rect(3, 13, 8, 1, 'E').rect(5, 2, 4, 4, 'k').rect(6, 3, 2, 4, 'e').rect(11, 8, 4, 4, 'k').rect(11, 9, 3, 2, 'e').rect(4, 7, 2, 1, 'g').rect(4, 7, 1, 3, 'g')),
  /** Pincel. */
  skins: art('koOlLpS', (g) => g.line(13, 1, 7, 7, 'O', 2).line(12, 1, 6, 7, 'o').rect(5, 8, 4, 2, 'S').rect(3, 9, 4, 4, 'l').rect(2, 12, 4, 2, 'L').rect(1, 14, 3, 1, 'p')),
  /** Engrenagem. */
  settings: art('kSsw', (g) => g.rect(6, 0, 4, 16, 'S').rect(0, 6, 16, 4, 'S').rect(2, 2, 3, 3, 'S').rect(11, 2, 3, 3, 'S').rect(2, 11, 3, 3, 'S').rect(11, 11, 3, 3, 'S').rect(3, 3, 10, 10, 'S').rect(4, 3, 8, 1, 's').rect(3, 4, 1, 7, 's').rect(6, 6, 4, 4, 'k').rect(6, 0, 4, 1, 'w')),
  /** Cadeado fechado. */
  lock: art('kSsgG', (g) => g.rect(4, 1, 8, 7, 'k').rect(5, 2, 6, 6, 's').rect(7, 4, 2, 4, 'k').rect(2, 7, 12, 8, 'k').rect(3, 8, 10, 6, 'g').rect(3, 12, 10, 2, 'G').rect(7, 9, 2, 4, 'k')),
  /** Interrogação num balão. */
  tutorial: art('kwn', (g) => g.rect(1, 0, 14, 12, 'k').rect(2, 1, 12, 10, 'w').rect(4, 12, 3, 2, 'k').rect(4, 11, 2, 2, 'w').rect(6, 2, 4, 2, 'n').rect(9, 3, 2, 3, 'n').rect(7, 5, 3, 2, 'n').rect(7, 8, 2, 2, 'n')),
} as const;

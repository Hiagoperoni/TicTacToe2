/** Folhas de exercício e cura em 16×16 (SPEC-023 §2.6): na folha, o desenho é a própria jogada. */

import type { SheetId } from '@ttt/shared/contracts';
import { Grid } from '../characters/grid';
import { palette } from '../characters/palette';
import type { ItemSprite } from './item';

/** Folha pautada com o canto dobrado. */
function sheet(draw: (g: Grid) => void): ItemSprite {
  const g = new Grid(16).rect(1, 0, 14, 16, 'a').frame(1, 0, 14, 16, 'k');
  for (const y of [4, 8, 12]) g.rect(2, y, 12, 1, 's');
  draw(g);
  g.rect(12, 0, 3, 3, '.').line(11, 0, 14, 3, 'k').rect(11, 1, 1, 2, 'k').rect(11, 3, 3, 1, 'k').dot(12, 2, 'w');
  return { palette: palette('aGgknRsw'), poses: { item: g.rows } };
}

/** Uma casa jogada. */
const mark = (g: Grid, x: number, y: number, letter = 'n'): Grid => g.rect(x, y, 3, 3, letter);

export const SHEET_ART: Readonly<Record<SheetId, ItemSprite>> = {
  straight: sheet((g) => mark(mark(mark(g.rect(2, 8, 12, 1, 'g'), 3, 7), 7, 7), 11, 7)),
  diagonal: sheet((g) => mark(mark(mark(g.line(3, 4, 12, 13, 'g'), 3, 4), 6, 7), 10, 11)),
  double: sheet((g) => {
    g.line(3, 12, 12, 5, 'g').line(3, 5, 12, 12, 'g');
    for (const [x, y] of [[3, 4], [10, 4], [3, 11], [10, 11]] as const) mark(g, x, y);
    mark(g, 6, 7, 'G').rect(7, 8, 1, 1, 'g');
  }),
  execution: sheet((g) => g.line(3, 4, 11, 12, 'R', 2).line(11, 4, 3, 12, 'R', 2)),
  velhaMult: sheet((g) => g.rect(4, 5, 8, 8, 'G').rect(4, 5, 7, 7, 'g').rect(6, 7, 3, 3, 'w')),
  velhaMax: sheet((g) => g.rect(3, 6, 3, 6, 'g').rect(7, 6, 3, 6, 'g').rect(11, 6, 2, 6, 'G')),
  chainMult: sheet((g) => g.frame(3, 6, 6, 5, 'n').frame(7, 6, 6, 5, 'n').rect(4, 7, 2, 1, 'g')),
  chainStart: sheet((g) => g.frame(5, 5, 6, 7, 'n').frame(6, 6, 4, 5, 'n').rect(7, 8, 2, 1, 'g')),
};

const HEART = ['..kkk...kkk...', '.krrrk.krrrk..', 'krwwrrkrrrrRk.', 'krwrrrrrrrrRk.', 'krrrrrrrrrrRk.', 'krrrrrrrrrrRk.', '.krrrrrrrrRk..', '..krrrrrrRk...', '...krrrrRk....', '....krrRk.....', '.....kRk......', '......k.......'];
/** Coração com a cruz de remédio. */
const heal = new Grid(16);
HEART.forEach((row, y) => Array.from(row).forEach((c, x) => c !== '.' && heal.dot(x + 1, y + 2, c)));
heal.rect(6, 5, 3, 7, 'w').rect(4, 7, 7, 3, 'w');
export const HEAL_ART: ItemSprite = { palette: palette('krwR'), poses: { item: heal.rows } };

/** Os sete elos em 16×16: um adesivo de caderno por elo, cada um com a sua silhueta (SPEC-034 §3). */

import type { TierId } from '@ttt/shared/contracts';
import { Grid } from '../characters/grid';
import { palette } from '../characters/palette';
import type { ItemSprite } from '../items/item';

const art = (letters: string, draw: (g: Grid) => Grid): ItemSprite => ({ palette: palette(letters), poses: { item: draw(new Grid(16)).rows } });

/** Estrela de cinco pontas, linha a linha. */
const STAR = (a: string, b: string): readonly string[] =>
  ['.....A.....', '.....A.....', '....AAA....', '....AAB....', 'AAAAAABBBBB', '.AAAAABBBB.', '..AAAABBB..', '...AAABB...', '..AAABBBB..', '..AAB.ABB..', '.AAB...ABB.', '.A.......B.'].map((row) => row.replaceAll('A', a).replaceAll('B', b));

export const TIER_ART: Readonly<Record<TierId, ItemSprite>> = {
  /** Bolinha de papel amassado. */
  paper: art('kasS', (g) => g.disc(7.5, 8, 5.4, 5.2, 'a').line(4, 6, 7, 8, 'S').line(7, 8, 6, 12, 'S').line(8, 4, 11, 7, 'S').line(11, 7, 9, 10, 'S').line(9, 10, 12, 11, 's').line(4, 10, 5, 11, 's').outline()),
  /** Clipe. */
  bronze: art('koO', (g) =>
    g.put(['..kkkkkkkk..', '.koooooooOk.', 'kookkkkkkoOk', 'kok......koO', 'kok.kkkk.koO', 'kokkoooOkkoO', 'kokkokkoOkoO', 'kokkokkoOkoO', 'kokkokkoOkoO', 'kokkokkoOkoO', 'kokkokkoOkkk', 'kokkkkkoOk..', 'kok...koOk..', 'kookkkooOk..', '.kooooOOk...', '..kkkkkk....'], 2, 0)),
  /** Estrela da professora. */
  silver: art('kwsS', (g) => g.put(STAR('w', 's'), 2, 2).dot(7, 5, 's').outline('k')),
  /** Estrela com fita. */
  gold: art('kygGrR', (g) => g.line(4, 9, 3, 14, 'r', 3).line(9, 9, 10, 14, 'R', 3).put(STAR('g', 'G'), 2, 0).dot(7, 2, 'y').rect(5, 4, 2, 1, 'y').outline()),
  /** Selo de cera com X. */
  platinum: art('kcCNw', (g) => g.disc(7.5, 7.5, 6.9, 6.9, 'C').disc(7.5, 7.5, 5.4, 5.4, 'c').line(4, 4, 10, 10, 'N', 2).line(10, 4, 4, 10, 'N', 2).line(4, 5, 10, 11, 'N', 2).line(10, 5, 4, 11, 'N', 2).rect(4, 2, 4, 1, 'w').rect(2, 4, 1, 3, 'w').outline()),
  /** Diamante lapidado. */
  diamond: art('kwlLc', (g) => {
    for (let y = 0; y < 4; y++) g.rect(4 - y, 2 + y, 8 + 2 * y, 1, 'l');
    for (let y = 0; y < 8; y++) g.rect(1 + y, 6 + y, 14 - 2 * y, 1, y === 0 ? 'w' : 'L');
    return g.line(4, 6, 7, 13, 'l', 2).rect(4, 2, 3, 1, 'w').line(3, 3, 1, 5, 'w').line(8, 2, 6, 5, 'w').line(8, 2, 10, 5, 'c').outline();
  }),
  /** O X do logo, aceso. */
  last: art('kygRrw', (g) => {
    for (const [x, y] of [[7, 0], [0, 7], [15, 7], [7, 15], [8, 0], [0, 8], [15, 8], [8, 15]] as const) g.dot(x, y, 'g');
    return g.line(2, 2, 11, 13, 'r', 3).line(11, 2, 2, 13, 'R', 3).line(3, 2, 7, 7, 'y').line(12, 2, 9, 6, 'g').rect(7, 7, 2, 2, 'w').outline();
  }),
};

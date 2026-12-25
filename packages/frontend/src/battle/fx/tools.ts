/** Utensílios da Dona Ana (SPEC-030 §2.4): tudo o que ela usa para brigar veio de casa. */

import { Grid } from '../../characters/grid';
import { palette } from '../../characters/palette';
import type { Sprite } from '../../characters/types';

type Tool = Sprite<'item'>;
const tool = (letters: string, size: number, draw: (g: Grid) => Grid): Tool => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(size)).outline().rows } });

/** Chinelo: a arma mais precisa que existe. */
const slipper = tool('cCwpR', 24, (g) => g.disc(12, 6.5, 5, 5.5, 'c').disc(12, 17, 4, 5, 'c').rect(9, 9, 7, 6, 'c').rect(15, 5, 2, 14, 'C').disc(12, 21, 3, 1, 'C').line(12, 4, 8, 11, 'p', 2).line(12, 4, 15, 11, 'p', 2).rect(12, 3, 2, 2, 'R').dot(10, 18, 'w').dot(11, 18, 'w').dot(13, 18, 'w'));
const pan = tool('nNSswoB', 24, (g) => g.line(14, 14, 21, 21, 'o', 2).line(15, 15, 21, 21, 'B', 1).disc(9, 9, 8, 8, 'N').disc(9, 9, 6.5, 6.5, 'n').line(4, 8, 8, 4, 'S', 1).line(4, 10, 10, 4, 's', 1));
const spoon = tool('oOBw', 24, (g) => g.line(9, 9, 20, 20, 'o', 2).line(10, 11, 20, 21, 'O', 1).disc(6.5, 6.5, 4.5, 5, 'o').disc(6.5, 7, 2.8, 3, 'O').dot(5, 5, 'B').dot(3, 5, 'w'));
const pin = tool('oOBwr', 24, (g) => g.rect(1, 11, 22, 3, 'r').rect(5, 8, 14, 9, 'o').rect(5, 14, 14, 3, 'O').rect(5, 9, 14, 1, 'w').rect(5, 8, 1, 9, 'B').rect(18, 8, 1, 9, 'B'));
const needle = tool('sSwpR', 24, (g) => g.line(2, 21, 18, 5, 's', 2).line(3, 21, 18, 6, 'S', 1).disc(19.5, 4, 2.5, 2.5, 'p').dot(19, 3, 'w'));
const yarn = tool('pRwr', 24, (g) => g.disc(11, 12, 8.5, 8.5, 'p').line(5, 8, 17, 17, 'R', 1).line(4, 12, 13, 19, 'R', 1).line(8, 5, 18, 12, 'R', 1).line(7, 17, 16, 6, 'r', 1).line(11, 19, 18, 10, 'r', 1).dot(7, 7, 'w').dot(8, 6, 'w').line(17, 19, 22, 21, 'p', 1));
const scissors = tool('sSwrR', 24, (g) => g.line(9, 13, 18, 1, 's', 2).line(13, 13, 5, 1, 'S', 2).disc(6, 18, 4, 4, 'r').disc(6, 18, 2, 2, '.').disc(17, 18, 4, 4, 'r').disc(17, 18, 2, 2, '.').rect(11, 12, 2, 2, 'w').line(9, 15, 11, 13, 'R', 1).line(14, 15, 12, 13, 'R', 1));
const broom = tool('oOBgGr', 24, (g) => g.line(20, 1, 10, 13, 'o', 2).line(21, 2, 11, 14, 'B', 1).line(9, 12, 14, 17, 'r', 2).disc(7, 18, 6, 4.5, 'g').line(3, 21, 8, 15, 'G', 1).line(6, 22, 10, 16, 'G', 1).line(10, 22, 12, 17, 'G', 1));
const bingo = tool('gGswrncO', 24, (g) => {
  g.disc(12, 10, 9, 9, 's').disc(12, 10, 7.6, 7.6, 'w');
  [[8, 12, 'r'], [13, 14, 'n'], [16, 10, 'g'], [11, 8, 'c'], [7, 7, 'n'], [15, 5, 'r']].forEach(([x, y, c]) => g.disc(x as number, y as number, 1.6, 1.6, c as string));
  return g.line(3, 10, 21, 10, 'g', 1).line(12, 1, 12, 19, 'g', 1).rect(6, 20, 13, 3, 'O').rect(21, 9, 2, 5, 'G');
});
const record = tool('nNrygw', 24, (g) => g.disc(12, 12, 11, 11, 'N').disc(12, 12, 9, 9, 'n').disc(12, 12, 8, 8, 'N').disc(12, 12, 6, 6, 'n').disc(12, 12, 4, 4, 'r').disc(12, 12, 1.2, 1.2, 'w').line(4, 8, 8, 4, 'w', 1).line(16, 20, 20, 16, 'w', 1).dot(10, 10, 'y').dot(14, 14, 'y'));

const padlock = tool('gGySsw', 24, (g) => g.disc(12, 8, 6, 7, 's').disc(12, 8, 3.8, 4.6, '.').rect(6, 8, 2, 4, 's').rect(17, 8, 2, 4, 'S').rect(3, 11, 18, 11, 'g').rect(3, 19, 18, 3, 'G').rect(3, 11, 18, 1, 'y').disc(12, 15, 1.8, 1.8, 'k').rect(11, 16, 3, 3, 'k').rect(5, 13, 1, 5, 'y'));
/** Bombinha de São João. */
const cracker = tool('rRgywo', 24, (g) => g.rect(6, 8, 11, 14, 'r').rect(14, 8, 3, 14, 'R').rect(6, 10, 11, 2, 'g').rect(6, 18, 11, 2, 'g').rect(7, 8, 1, 14, 'w').line(11, 7, 14, 2, 'o', 1).disc(15, 2, 2, 2, 'y').dot(15, 2, 'w').dot(18, 1, 'g').dot(17, 4, 'g'));

export const TOOLS = { slipper, pan, spoon, pin, needle, yarn, scissors, broom, bingo, record, padlock, cracker } as const;
export type ToolId = keyof typeof TOOLS;

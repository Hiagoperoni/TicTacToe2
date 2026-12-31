/** Enfeites das ilhas e das mesas dos chefes (SPEC-040 §2.1): um pedaço do mundo de cada um, em 16×16. */

import { Grid } from '../../characters/grid';
import { palette } from '../../characters/palette';
import type { Sprite } from '../../characters/types';

export type Decor = Sprite<'item'>;
const decor = (letters: string, draw: (g: Grid) => Grid): Decor => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(16)).outline().rows } });

// Papelaria
const shaving = decor('gow', (g) => g.disc(7.5, 7.5, 6, 6, 'g').disc(7.5, 7.5, 4.8, 4.8, 'o').disc(7.5, 7.5, 1.8, 1.8, '.').rect(8, 8, 7, 7, '.').line(3, 5, 6, 3, 'w', 1));
const stub = decor('gGpsow', (g) => g.rect(5, 1, 6, 3, 'p').rect(5, 4, 6, 1, 's').rect(5, 5, 6, 9, 'g').rect(9, 5, 2, 9, 'G').rect(5, 5, 1, 9, 'w'));
const quill = decor('wsNnl', (g) => g.line(13, 1, 7, 9, 'w', 2).line(14, 3, 9, 8, 's', 1).rect(3, 9, 9, 5, 'n').rect(3, 13, 9, 1, 'N').rect(5, 8, 5, 1, 'N').rect(4, 10, 2, 2, 'l'));
const chalk = decor('wspRr', (g) => g.line(2, 12, 11, 12, 'w', 3).line(2, 13, 12, 13, 's', 2).line(5, 8, 12, 5, 'p', 3).line(2, 4, 6, 2, 'w', 2));
const sheet = decor('ws', (g) => g.rect(3, 2, 10, 12, 'w').rect(3, 13, 10, 1, 's').rect(12, 5, 1, 9, 's').rect(10, 2, 3, 3, '.').rect(10, 4, 2, 1, 's'));
const crayon = decor('eEawc', (g) => g.line(3, 11, 10, 4, 'e', 4).line(5, 12, 12, 5, 'E', 2).line(5, 9, 7, 7, 'a', 4).rect(12, 2, 2, 2, 'e'));
// Natureza de mentira
const tulip = decor('eErRp', (g) => g.rect(7, 8, 2, 7, 'e').line(3, 10, 6, 14, 'E', 2).line(12, 10, 9, 14, 'E', 2).disc(7.5, 5, 3.8, 3.4, 'r').rect(4, 1, 1, 3, 'r').rect(11, 1, 1, 3, 'r').rect(7, 1, 2, 3, 'p').rect(9, 6, 2, 2, 'R'));
const bush = decor('eEr', (g) => g.disc(5, 9, 4, 4, 'e').disc(10.5, 8, 4, 5, 'e').rect(2, 11, 12, 3, 'E').dot(5, 7, 'r').dot(11, 6, 'r').dot(9, 10, 'r'));
const crystal = decor('cCwS', (g) => {
  for (let y = 0; y < 13; y++) g.rect(7 - Math.min(3, y), 1 + y, 1 + Math.min(6, y * 2), 1, 'c');
  return g.rect(8, 4, 3, 10, 'C').rect(6, 4, 1, 7, 'w').rect(1, 9, 3, 5, 'c').rect(3, 10, 1, 4, 'C').rect(12, 8, 3, 6, 'c').rect(14, 9, 1, 5, 'S');
});
const daisy = decor('eprgw', (g) => g.rect(7, 8, 2, 7, 'e').rect(4, 11, 3, 2, 'e').disc(7.5, 2, 1.6, 1.6, 'p').disc(7.5, 8, 1.6, 1.6, 'p').disc(4, 5, 1.6, 1.6, 'p').disc(11, 5, 1.6, 1.6, 'p').disc(7.5, 5, 1.8, 1.8, 'g'));
const sun = decor('gyk', (g) => g.disc(7.5, 7.5, 4.2, 4.2, 'g').line(7, 0, 7, 1, 'g', 2).line(7, 14, 7, 15, 'g', 2).line(0, 7, 1, 7, 'g', 1).line(14, 7, 15, 7, 'g', 1).rect(2, 2, 1, 2, 'g').rect(12, 2, 2, 1, 'g').rect(2, 12, 2, 1, 'g').rect(12, 12, 2, 1, 'g').dot(6, 7, 'k').dot(9, 7, 'k').rect(6, 9, 4, 1, 'k').rect(5, 5, 2, 1, 'y'));
// Coisas de gente
const coins = decor('gGy', (g) => {
  for (let i = 0; i < 5; i++) g.rect(2, 12 - i * 2, 6, 1, 'g').rect(2, 13 - i * 2, 6, 1, 'G');
  for (let i = 0; i < 3; i++) g.rect(9, 12 - i * 2, 5, 1, 'g').rect(9, 13 - i * 2, 5, 1, 'G');
  return g.rect(3, 4, 3, 1, 'y').rect(10, 8, 2, 1, 'y');
});
const purse = decor('oOBg', (g) => g.disc(7.5, 10, 5.8, 4.8, 'o').rect(6, 2, 4, 3, 'o').rect(5, 5, 6, 1, 'B').rect(10, 10, 3, 4, 'O').rect(6, 8, 4, 1, 'g').rect(6, 9, 1, 1, 'g').rect(6, 10, 4, 1, 'g').rect(9, 11, 1, 1, 'g').rect(6, 12, 4, 1, 'g'));
const bell = decor('gGyS', (g) => g.disc(7.5, 6, 4.4, 4.6, 'g').rect(3, 7, 10, 4, 'g').rect(2, 11, 12, 2, 'G').rect(10, 4, 2, 7, 'G').rect(6, 13, 4, 1, 'S').rect(5, 4, 1, 4, 'y').rect(7, 1, 2, 1, 'G'));
const button = decor('rRpk', (g) => g.disc(7.5, 7.5, 6, 6, 'r').disc(8, 8.5, 4.4, 4.4, 'R').disc(7.5, 7.5, 4, 4, 'r').dot(6, 6, 'k').dot(9, 6, 'k').dot(6, 9, 'k').dot(9, 9, 'k').rect(4, 3, 3, 1, 'p'));
const mothball = decor('wsS', (g) => g.disc(5, 10, 3.6, 3.6, 'w').disc(11, 11, 3, 3, 'w').disc(8.5, 5, 3, 3, 'w').rect(5, 12, 3, 1, 's').rect(11, 13, 2, 1, 'S').rect(9, 7, 2, 1, 's'));
const signpost = decor('oOBrw', (g) => g.rect(7, 3, 2, 12, 'B').rect(2, 2, 10, 4, 'o').rect(12, 3, 1, 2, 'o').rect(2, 5, 10, 1, 'O').rect(4, 8, 9, 3, 'r').rect(3, 9, 1, 1, 'r').rect(4, 3, 5, 1, 'B').rect(6, 9, 5, 1, 'w'));
const letter = decor('wsrS', (g) => g.rect(1, 4, 14, 9, 'w').line(1, 4, 7, 9, 'S', 1).line(14, 4, 8, 9, 'S', 1).rect(7, 8, 2, 2, 'r').rect(1, 12, 14, 1, 's'));
const apple = decor('rRewB', (g) => g.disc(5.5, 9, 4, 4.6, 'r').disc(9.5, 9, 4, 4.6, 'r').rect(11, 9, 2, 4, 'R').rect(7, 2, 1, 4, 'B').rect(9, 2, 4, 2, 'e').rect(3, 7, 1, 3, 'w'));
const fish = decor('wsk', (g) => g.disc(4, 8, 3, 3, 'w').rect(6, 8, 7, 1, 'w').rect(8, 6, 1, 5, 'w').rect(10, 6, 1, 5, 's').rect(12, 5, 2, 3, 'w').rect(12, 9, 2, 3, 'w').dot(3, 7, 'k'));
const pepper = decor('rRpeE', (g) => g.rect(9, 1, 2, 3, 'e').rect(6, 4, 7, 2, 'E').disc(9, 7, 3.6, 2.6, 'r').line(8, 9, 4, 13, 'r', 4).rect(2, 13, 3, 1, 'r').line(11, 8, 7, 13, 'R', 1).rect(7, 6, 1, 3, 'p'));
const heart = decor('rRpw', (g) => g.disc(4.6, 5.5, 3.4, 3.4, 'r').disc(10.4, 5.5, 3.4, 3.4, 'r').rect(2, 7, 12, 2, 'r').rect(3, 9, 10, 1, 'r').rect(4, 10, 8, 1, 'r').rect(5, 11, 6, 1, 'r').rect(6, 12, 4, 1, 'r').rect(7, 13, 2, 1, 'r').rect(3, 4, 2, 2, 'w').rect(11, 7, 2, 2, 'R'));
const medal = decor('rRgGyw', (g) => g.line(3, 1, 6, 7, 'r', 3).line(11, 1, 8, 7, 'R', 3).disc(7.5, 10, 4.4, 4.4, 'g').rect(10, 10, 2, 3, 'G').rect(7, 8, 2, 5, 'w').rect(6, 9, 1, 1, 'w'));
const star = decor('gGy', (g) => g.rect(7, 1, 2, 4, 'g').rect(1, 5, 14, 2, 'g').rect(3, 7, 10, 2, 'g').rect(4, 9, 8, 2, 'g').rect(3, 11, 4, 2, 'g').rect(9, 11, 4, 2, 'G').rect(2, 13, 2, 1, 'g').rect(12, 13, 2, 1, 'G').rect(7, 3, 1, 5, 'y').rect(6, 2, 4, 3, 'g'));
const top = decor('rRgywS', (g) => {
  g.rect(7, 0, 2, 3, 'S').rect(4, 3, 8, 2, 'g');
  for (let y = 0; y < 8; y++) g.rect(1 + y, 5 + y, 14 - y * 2, 1, y % 3 === 2 ? 'y' : 'r');
  return g.rect(10, 5, 4, 1, 'R').rect(9, 6, 4, 1, 'R').rect(7, 13, 2, 2, 'S').rect(3, 5, 2, 1, 'w');
});
const spool = decor('oOpRw', (g) => g.rect(3, 1, 10, 3, 'o').rect(3, 12, 10, 3, 'o').rect(3, 3, 10, 1, 'O').rect(3, 14, 10, 1, 'O').rect(4, 4, 8, 8, 'p').rect(4, 5, 8, 1, 'R').rect(4, 7, 8, 1, 'R').rect(4, 9, 8, 1, 'R').rect(5, 4, 1, 8, 'w'));
const candy = decor('pRwc', (g) => g.rect(4, 5, 8, 6, 'p').rect(6, 5, 2, 6, 'w').rect(10, 5, 1, 6, 'R').rect(1, 4, 2, 3, 'c').rect(1, 9, 2, 3, 'c').rect(2, 7, 2, 2, 'c').rect(13, 4, 2, 3, 'c').rect(13, 9, 2, 3, 'c').rect(12, 7, 2, 2, 'c'));
const goo = decor('pRw', (g) => g.disc(7.5, 10.5, 6.4, 3.4, 'p').disc(7, 6, 3.4, 4, 'p').rect(3, 12, 10, 1, 'R').rect(5, 4, 2, 2, 'w').dot(4, 9, 'w'));
const lamppost = decor('Nnygw', (g) => g.rect(7, 6, 2, 9, 'N').rect(5, 14, 6, 1, 'N').rect(4, 1, 8, 1, 'n').rect(5, 2, 6, 4, 'y').rect(7, 3, 2, 2, 'w').rect(5, 6, 6, 1, 'n'));
const eyes = decor('NLy', (g) => g.disc(7.5, 9, 6, 5, 'N').rect(3, 4, 2, 2, 'N').rect(11, 4, 2, 2, 'N').rect(4, 8, 3, 2, 'y').rect(9, 8, 3, 2, 'y').dot(6, 9, 'k').dot(9, 9, 'k').rect(6, 12, 4, 1, 'L'));
const shirt = decor('cCwS', (g) => g.rect(7, 0, 2, 2, 'S').rect(4, 3, 8, 11, 'c').rect(1, 3, 3, 5, 'c').rect(12, 3, 3, 5, 'C').rect(6, 3, 4, 2, 'w').rect(10, 5, 2, 9, 'C').rect(7, 6, 1, 1, 'w').rect(7, 9, 1, 1, 'w').rect(7, 12, 1, 1, 'w'));
const puff = decor('ws', (g) => g.disc(4.5, 9, 3.6, 3.4, 'w').disc(10.5, 9.5, 4, 3.6, 'w').disc(7.5, 5.5, 3.8, 3.6, 'w').rect(3, 12, 10, 1, 's').rect(11, 10, 2, 2, 's'));

export const DECOR = { shaving, stub, quill, chalk, sheet, crayon, tulip, bush, crystal, daisy, sun, coins, purse, bell, button, mothball, signpost, letter, apple, fish, pepper, heart, medal, star, top, spool, candy, goo, lamppost, eyes, shirt, puff } as const;

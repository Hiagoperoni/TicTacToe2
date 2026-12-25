/** Objetos de cena dos desfechos (SPEC-030 §2.5): um ou dois para cada chefe. */

import { Grid } from '../../characters/grid';
import { palette } from '../../characters/palette';
import type { Sprite } from '../../characters/types';

type Piece = Sprite<'item'>;
const piece = (letters: string, size: number, draw: (g: Grid) => Grid): Piece => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(size)).outline().rows } });

/** Apontador de mesa, de manivela. */
const sharpener = piece('rRsSnwo', 32, (g) => g.rect(6, 10, 18, 14, 'r').rect(6, 20, 18, 4, 'R').rect(8, 11, 14, 1, 'w').disc(15, 14, 5, 4, 'n').disc(15, 14, 3, 2.4, 'S').rect(3, 25, 24, 3, 's').rect(3, 27, 24, 1, 'S').line(24, 16, 29, 16, 's', 1).line(28, 9, 28, 16, 's', 2).disc(28.5, 7, 2, 2, 'o'));
/** Bandeirinha branca do toco. */
const flag = piece('wso', 24, (g) => g.rect(6, 3, 2, 19, 'o').rect(8, 4, 12, 8, 'w').rect(8, 10, 12, 2, 's').rect(18, 6, 2, 6, 's'));
const safe = piece('nNgGsSw', 32, (g) => g.rect(3, 3, 26, 24, 'n').rect(3, 23, 26, 4, 'N').rect(26, 3, 3, 24, 'N').rect(6, 6, 18, 16, 'S').rect(7, 7, 16, 14, 's').disc(15, 14, 4.5, 4.5, 'g').disc(15, 14, 2, 2, 'G').line(15, 9, 15, 19, 'G', 1).line(10, 14, 20, 14, 'G', 1).rect(6, 28, 4, 2, 'N').rect(22, 28, 4, 2, 'N').rect(5, 4, 8, 1, 'w'));
const receipt = piece('wsrnS', 32, (g) => {
  g.rect(8, 1, 16, 27, 'w');
  for (let y = 4; y < 20; y += 3) g.rect(10, y, 7, 1, 'S').rect(19, y, 3, 1, 'n');
  for (let x = 8; x < 24; x += 4) g.rect(x, 28, 2, 2, 'w');
  return g.rect(10, 22, 12, 1, 'n').line(11, 24, 20, 26, 'r', 2).rect(22, 1, 2, 27, 's');
});
/** O Apressado contra o vidro: mostrador rachado, molas e engrenagens. */
const splat = piece('nNwcgGsSr', 32, (g) => g.disc(16, 15, 12, 10, 'n').disc(16, 15, 9.5, 7.8, 'w').disc(5, 7, 3, 3, 'g').disc(27, 8, 3, 3, 'g').disc(5, 7, 1, 1, 'G').disc(27, 8, 1, 1, 'G').line(7, 23, 4, 29, 's', 2).line(25, 23, 28, 29, 's', 2).disc(13, 28, 2, 2, 'G').disc(21, 29, 1.6, 1.6, 'g').line(8, 9, 14, 14, 'k', 1).line(14, 14, 11, 21, 'k', 1).line(14, 14, 24, 18, 'S', 1).line(10, 11, 13, 14, 'k', 1).line(13, 11, 10, 14, 'k', 1).line(19, 11, 22, 14, 'k', 1).line(22, 11, 19, 14, 'k', 1).rect(14, 18, 6, 2, 'k').rect(15, 19, 4, 3, 'r').line(16, 6, 12, 2, 'r', 1).line(17, 6, 23, 1, 'r', 1));
const lamp = piece('gGywSrs', 32, (g) => {
  g.rect(15, 0, 2, 7, 'S').rect(13, 7, 6, 3, 's');
  for (let y = 0; y < 8; y++) g.rect(13 - y, 10 + y, 6 + y * 2, 1, y < 2 ? 'g' : 'r');
  return g.rect(6, 17, 20, 1, 'g').disc(16, 20, 5, 5, 'y').disc(15, 19, 2.4, 2.4, 'w');
});
const mailbox = piece('rRwnysB', 32, (g) => g.rect(14, 22, 5, 9, 'B').rect(5, 9, 22, 14, 'r').disc(16, 9, 11, 6.5, 'r').rect(5, 19, 22, 4, 'R').rect(9, 11, 14, 3, 'n').rect(9, 10, 14, 1, 'w').rect(11, 16, 10, 2, 'w').rect(27, 8, 2, 7, 's').rect(27, 6, 4, 4, 'y'));
const pie = piece('oOBgywsrR', 32, (g) => {
  g.disc(16, 20, 14, 6, 's').disc(16, 18, 13, 6, 'o').disc(16, 17, 11, 4.6, 'r');
  for (let i = -8; i <= 8; i += 5) g.line(16 + i - 3, 13, 16 + i + 3, 21, 'g', 2).line(16 + i + 3, 13, 16 + i - 3, 21, 'g', 1);
  return g.rect(4, 22, 24, 2, 'O').line(11, 9, 12, 4, 'w', 1).line(16, 8, 15, 2, 'w', 1).line(21, 9, 22, 4, 'w', 1);
});
const paperball = piece('awsS', 24, (g) => g.disc(12, 12, 9.5, 9.5, 'a').line(5, 9, 12, 13, 'S', 1).line(12, 13, 18, 7, 'S', 1).line(12, 13, 10, 20, 's', 1).line(6, 15, 10, 17, 's', 1).line(15, 17, 19, 13, 'S', 1).disc(9, 6, 2, 1.4, 'w'));
const bin = piece('sSnNc', 32, (g) => {
  for (let y = 0; y < 20; y++) g.rect(6 + Math.floor(y / 6), 10 + y, 20 - Math.floor(y / 6) * 2, 1, 's');
  for (let x = 9; x < 25; x += 4) g.rect(x, 12, 1, 17, 'S');
  return g.rect(4, 7, 24, 3, 'n').rect(4, 9, 24, 1, 'N').rect(5, 7, 10, 1, 'c');
});
/** Chapéu de burro, da Professora. */
const dunce = piece('wsrR', 24, (g) => {
  for (let y = 0; y < 17; y++) g.rect(12 - Math.floor(y * 0.45), 2 + y, 1 + Math.floor(y * 0.9), 1, 'w');
  return g.rect(4, 19, 17, 2, 's').rect(10, 9, 5, 1, 'r').rect(10, 9, 1, 7, 'r').rect(14, 9, 1, 7, 'r').rect(10, 15, 5, 1, 'r');
});
/** Carimbo vermelho: devolver ao remetente, conta paga. */
const stamp = piece('oOBrRn', 24, (g) => g.disc(12, 5, 4, 4, 'o').rect(10, 8, 5, 6, 'O').rect(5, 14, 15, 4, 'B').rect(4, 18, 17, 3, 'r').rect(4, 20, 17, 1, 'R'));
const glasses = piece('nwcC', 24, (g) => g.disc(6, 12, 5, 5, 'n').disc(17, 12, 5, 5, 'n').disc(6, 12, 3.4, 3.4, 'c').disc(17, 12, 3.4, 3.4, 'c').rect(10, 11, 4, 2, 'n').dot(5, 10, 'w').dot(16, 10, 'w'));
/** Folha do caderno: serve de página que vira e de buraco roído. */
const page = piece('awcrs', 32, (g) => {
  g.rect(2, 2, 28, 28, 'a').rect(6, 2, 1, 28, 'r');
  for (let y = 6; y < 29; y += 4) g.rect(2, y, 28, 1, 'c');
  return g.rect(28, 2, 2, 28, 's');
});

export const PIECES = { sharpener, flag, safe, receipt, splat, lamp, mailbox, pie, paperball, bin, dunce, stamp, glasses, page } as const;

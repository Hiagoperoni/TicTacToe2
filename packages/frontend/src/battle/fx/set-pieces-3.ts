/** Objetos de cena dos cinco chefes da SPEC-039: os do poder, os da Dona Ana e o que sobra deles. */

import { Grid } from '../../characters/grid';
import { palette } from '../../characters/palette';
import type { Sprite } from '../../characters/types';

type Piece = Sprite<'item'>;
const piece = (letters: string, size: number, draw: (g: Grid) => Grid): Piece => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(size)).outline().rows } });

/** Ioiozinho na ponta do barbante: desce, dorme e volta. */
const yoyo = piece('rRgawy', 32, (g) => {
  g.rect(16, 0, 1, 10, 'w').disc(16, 20, 10, 10, 'r').disc(17, 21, 8.6, 8.6, 'R').disc(16, 20, 8.8, 8.8, 'r').disc(16, 20, 6.4, 6.4, 'g').disc(16, 20, 5.2, 5.2, 'a');
  return g.disc(16, 20, 2, 2, 'r').rect(10, 13, 3, 1, 'w').rect(9, 14, 1, 3, 'w').rect(13, 17, 2, 1, 'y');
});
/** Prendedor de roupa: segura um par que não é par. */
const peg = piece('oOBsSw', 32, (g) => g.line(12, 2, 14, 29, 'o', 4).line(19, 2, 17, 29, 'O', 3).rect(11, 2, 1, 9, 'w').rect(10, 13, 13, 4, 's').rect(10, 16, 13, 1, 'S').rect(15, 24, 2, 5, 'B').rect(15, 2, 3, 9, '.'));
/** O chumaço mascado, com a marca dos dentes. */
const wad = piece('pRbw', 32, (g) => g.disc(15, 18, 11, 8, 'p').disc(8, 21, 6, 5, 'p').disc(23, 20, 6, 6, 'p').line(6, 25, 26, 25, 'R', 3).rect(14, 14, 2, 6, 'R').rect(19, 14, 2, 6, 'R').rect(9, 15, 2, 5, 'R').rect(8, 12, 5, 1, 'w').rect(6, 14, 2, 2, 'w').disc(24, 21, 2, 2, 'b'));
/** A bola, do tamanho de uma avó. */
const bubble = piece('pbwR', 32, (g) => g.disc(16, 16, 14, 14, 'p').disc(18, 18, 11.4, 11.4, 'b').disc(16, 16, 11.8, 11.8, 'p').rect(8, 6, 6, 2, 'w').rect(6, 8, 2, 6, 'w').rect(15, 5, 2, 1, 'w').line(22, 27, 27, 21, 'R', 1).rect(14, 29, 4, 2, 'R'));
/** Mão de sombra: dedos compridos, luz só na beirada. */
const claw = piece('NnlL', 32, (g) => {
  g.disc(16, 22, 8, 7, 'n').rect(12, 25, 9, 7, 'L');
  for (const [x, top, tilt] of [[7, 9, -3], [12, 3, -1], [17, 2, 1], [22, 6, 3]] as const) g.line(x + 1, 21, x + tilt, top, 'n', 3).line(x + 1, 20, x + tilt, top, 'l', 1);
  return g.line(23, 24, 29, 17, 'n', 3).line(23, 23, 29, 16, 'l', 1).disc(17, 23, 4, 3.6, 'N');
});
/** O ferro visto de cima: bico, cabo e a sola quente aparecendo na borda. */
const press = piece('rRoOsSgyw', 32, (g) => {
  for (let y = 1; y < 31; y++) {
    const w = Math.round(Math.min(11, 1.5 + Math.sqrt(y) * 2.2));
    g.rect(16 - w, y, w * 2 + 1, 1, y > 27 ? 'S' : 's').rect(16 - w + 2, y, Math.max(0, w * 2 - 3), 1, 'r').rect(16 + w - 4, y, y > 5 ? 3 : 0, 1, 'R');
  }
  return g.rect(13, 9, 7, 17, 'O').rect(13, 9, 5, 17, 'o').rect(14, 10, 1, 13, 'w').rect(8, 24, 3, 3, 'y').rect(9, 13, 1, 8, 'w');
});

/** A outra meia do par, dobrada: estava atrás da máquina desde 1974. */
const pair = piece('wcpCReEsgn', 32, (g) => {
  g.disc(16, 17, 12, 9, 'w');
  for (const [x, c] of [[6, 'c'], [11, 'p'], [16, 'c'], [21, 'p']] as const) g.rect(x, 10, 3, 14, c);
  return g.rect(4, 20, 24, 2, 's').disc(16, 11, 7, 5, 'e').rect(10, 13, 13, 2, 'E').disc(12, 10, 2, 2, 'n').disc(20, 10, 2.2, 2.2, 'g').dot(11, 9, 'w').dot(19, 9, 'w');
});
/** Pedra de gelo: chiclete gelado solta inteiro. */
const ice = piece('cCwsS', 32, (g) => g.rect(6, 9, 18, 17, 'c').line(6, 8, 10, 4, 'w', 1).rect(10, 4, 18, 5, 'w').line(24, 9, 27, 6, 'C', 3).rect(24, 8, 4, 15, 'C').rect(8, 11, 2, 9, 'w').rect(12, 11, 5, 2, 'w').line(14, 22, 20, 16, 's', 2).rect(6, 25, 18, 1, 'C'));
/** Chiclete congelado: a cara de quem não esperava. */
const frozen = piece('pRcCwsS', 32, (g) => g.rect(3, 5, 26, 24, 'c').rect(26, 5, 3, 24, 'C').rect(3, 27, 26, 2, 'C').disc(15, 18, 8, 7, 'p').rect(8, 21, 15, 3, 'R').rect(10, 9, 10, 4, 's').rect(10, 15, 3, 3, 'k').rect(17, 15, 3, 3, 'k').rect(13, 20, 4, 1, 'k').rect(5, 7, 2, 12, 'w').rect(9, 7, 5, 1, 'w').line(20, 26, 25, 20, 'w', 1));
/** Abajur de mesa, aceso: não há sombra que cresça com luz em cima. */
const lamp = piece('gGywoOB', 32, (g) => {
  for (let y = 0; y < 12; y++) g.rect(11 - Math.round(y * 0.7), 3 + y, 10 + Math.round(y * 1.4), 1, 'g').rect(18 + Math.round(y * 0.5), 3 + y, 3, 1, 'G');
  return g.rect(4, 14, 24, 1, 'y').rect(9, 15, 14, 2, 'w').rect(15, 15, 3, 11, 'o').rect(17, 15, 1, 11, 'O').rect(8, 26, 17, 3, 'o').rect(8, 28, 17, 1, 'B').rect(10, 5, 2, 7, 'y');
});
/** A sombra do tamanho certo: rente ao chão, com os óculos no lugar. */
const puddle = piece('NnLlyw', 32, (g) => g.disc(16, 26, 15, 4.4, 'n').disc(16, 26.6, 12, 3, 'L').disc(16, 25, 8, 2, 'N').rect(2, 24, 6, 1, 'l').rect(9, 22, 9, 1, 'l').frame(10, 24, 5, 3, 'y').frame(17, 24, 5, 3, 'y').rect(15, 25, 2, 1, 'y'));
/** Tomada de pino redondo, com o fio de pano. */
const plug = piece('oOBgGsw', 24, (g) => g.line(1, 20, 8, 14, 'o', 2).line(2, 22, 8, 16, 'O', 1).rect(8, 8, 8, 9, 'B').rect(8, 8, 8, 1, 'o').rect(9, 9, 1, 6, 'w').rect(16, 9, 6, 2, 'g').rect(16, 14, 6, 2, 'g').rect(21, 9, 1, 2, 'G').rect(21, 14, 1, 2, 'G'));
/** Ela, passada a ferro: dobrada como lençol, de óculos e tudo. */
const folded = piece('lLwsnfgy', 32, (g) => g.rect(3, 18, 26, 4, 'l').rect(3, 21, 26, 1, 'L').rect(4, 22, 25, 4, 'w').rect(4, 25, 25, 1, 's').rect(3, 26, 26, 3, 'l').rect(3, 28, 26, 1, 'L').rect(9, 13, 14, 5, 's').rect(9, 13, 14, 1, 'w').rect(10, 15, 5, 3, 'n').rect(17, 15, 5, 3, 'n').rect(11, 16, 3, 1, 'w').rect(18, 16, 3, 1, 'w').rect(15, 15, 2, 1, 'f'));

export const PIECES_3 = { yoyo, peg, wad, bubble, claw, press, pair, ice, frozen, lamp, puddle, plug, folded } as const;

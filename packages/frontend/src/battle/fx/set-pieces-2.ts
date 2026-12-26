/** Objetos de cena dos seis chefes da SPEC-030 §2.4: os do poder (32×32) e os do desfecho. */

import { Grid } from '../../characters/grid';
import { palette } from '../../characters/palette';
import type { Sprite } from '../../characters/types';

type Piece = Sprite<'item'>;
const piece = (letters: string, size: number, draw: (g: Grid) => Grid): Piece => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(size)).outline().rows } });

/** A pata do gato, vinda de cima, com as almofadinhas à mostra. */
const paw = piece('nNpwR', 32, (g) => g.rect(10, 0, 12, 18, 'N').rect(10, 0, 3, 18, 'n').disc(16, 21, 9, 8, 'N').disc(8, 19, 3, 3.6, 'N').disc(24, 19, 3, 3.6, 'N').disc(16, 23, 4, 3, 'p').disc(9.5, 18.5, 1.7, 2.2, 'p').disc(13.5, 16, 1.7, 2.2, 'p').disc(18.5, 16, 1.7, 2.2, 'p').disc(22.5, 18.5, 1.7, 2.2, 'p').rect(15, 24, 3, 1, 'R').rect(8, 13, 1, 2, 'w').rect(13, 11, 1, 2, 'w').rect(19, 11, 1, 2, 'w').rect(23, 13, 1, 2, 'w'));
/** Panelinha de pressão, pronta para passar do ponto. */
const cooker = piece('sSwBryg', 32, (g) => g.rect(6, 12, 20, 14, 's').rect(22, 12, 4, 14, 'S').rect(8, 26, 16, 1, 'S').rect(7, 13, 1, 11, 'w').rect(4, 9, 24, 3, 'S').rect(7, 7, 18, 2, 's').rect(8, 7, 8, 1, 'w').rect(11, 4, 10, 3, 'B').rect(15, 1, 2, 3, 'r').rect(1, 14, 5, 3, 'B').rect(26, 14, 5, 3, 'B').disc(16, 19, 4.6, 4.6, 'w').line(16, 19, 19, 16, 'r', 1).dot(16, 19, 'k').rect(12, 19, 1, 1, 'S').rect(16, 15, 1, 1, 'S').rect(20, 19, 1, 1, 'r'));
const padlock = piece('gGySsw', 32, (g) => g.disc(16, 11, 8, 9, 's').disc(16, 11, 5, 6, '.').rect(8, 11, 3, 5, 's').rect(21, 11, 3, 5, 'S').rect(5, 15, 22, 14, 'g').rect(5, 25, 22, 4, 'G').rect(5, 15, 22, 1, 'y').rect(23, 15, 4, 14, 'G').rect(7, 17, 2, 6, 'y').disc(16, 20, 2.4, 2.4, 'k').rect(15, 21, 3, 4, 'k'));
/** Folha que esqueceu tudo: nem pauta sobrou. */
const sheet = piece('wscS', 32, (g) => g.rect(2, 3, 28, 24, 'w').rect(27, 3, 3, 24, 's').line(3, 27, 9, 29, 'w', 4).line(13, 28, 18, 28, 'w', 3).line(21, 27, 27, 29, 'w', 3).rect(4, 8, 20, 1, 'c').rect(6, 13, 9, 1, 'c').disc(12, 18, 1, 1, 'S').disc(16, 18, 1, 1, 'S').disc(20, 18, 1, 1, 'S'));
const cloth = piece('rRpwy', 32, (g) => {
  g.rect(4, 7, 24, 18, 'r').line(4, 24, 27, 26, 'R', 2).rect(24, 7, 4, 18, 'R').line(6, 5, 24, 7, 'r', 3);
  for (let y = 9; y < 24; y += 5) for (let x = 7 + (y % 2) * 2; x < 25; x += 5) g.rect(x, y, 2, 2, 'w');
  return g.line(12, 11, 9, 22, 'R', 1).line(20, 10, 22, 22, 'R', 1);
});
/** Esparadrapo com coração: cura até golpe que valeu. */
const bandaid = piece('fFwbr', 32, (g) => g.line(5, 20, 20, 5, 'f', 7).line(5, 21, 20, 6, 'f', 7).line(10, 22, 24, 8, 'F', 2).rect(11, 11, 10, 10, 'w').disc(14, 14.5, 2, 2, 'r').disc(18, 14.5, 2, 2, 'r').rect(13, 15, 7, 2, 'r').rect(14, 17, 5, 1, 'r').rect(15, 18, 3, 1, 'r'));

/** Caixa de papelão: se cabe, ele senta. */
const box = piece('oOBswr', 32, (g) => g.rect(4, 13, 24, 16, 'o').rect(22, 13, 6, 16, 'O').line(1, 9, 5, 13, 'O', 3).line(27, 13, 29, 9, 'O', 2).rect(4, 13, 24, 2, 'B').rect(13, 15, 4, 14, 's').rect(7, 22, 4, 4, 'r').rect(8, 21, 2, 1, 'w'));
const shutBox = piece('oOBsywnr', 32, (g) => g.rect(4, 10, 24, 19, 'o').rect(22, 10, 6, 19, 'O').rect(3, 8, 26, 4, 'o').rect(3, 11, 26, 1, 'B').rect(13, 8, 5, 21, 's').rect(7, 16, 6, 4, 'k').rect(19, 16, 6, 4, 'k').rect(8, 17, 3, 2, 'y').rect(20, 17, 3, 2, 'y').dot(9, 17, 'k').dot(21, 17, 'k').rect(8, 24, 4, 3, 'r'));
const bowl = piece('nNwBOrescg', 32, (g) => g.disc(16, 18, 13, 5, 'B').disc(11, 17, 3, 1.8, 'O').disc(19, 18.5, 3, 1.6, 'O').rect(14, 15, 3, 2, 'r').rect(21, 16, 3, 2, 'r').rect(9, 19, 2, 1, 'e').disc(16, 24, 12, 5, 'n').rect(3, 19, 26, 5, 'n').rect(3, 19, 26, 1, 'w').rect(23, 20, 5, 6, 'N').rect(11, 29, 11, 1, 'N').line(10, 11, 12, 6, 's', 1).line(16, 10, 18, 4, 's', 1).line(22, 11, 23, 7, 's', 1));
const lid = piece('sSwBr', 32, (g) => g.rect(3, 19, 26, 3, 'S').rect(6, 15, 20, 4, 's').rect(7, 15, 9, 1, 'w').rect(11, 11, 10, 4, 'B').rect(15, 7, 2, 4, 'r'));
const key = piece('gGyr', 24, (g) => g.disc(6, 7, 5, 5, 'g').disc(6, 7, 2.4, 2.4, '.').line(9, 10, 20, 21, 'g', 2).line(10, 12, 20, 22, 'G', 1).line(15, 17, 18, 14, 'g', 2).line(18, 20, 21, 17, 'g', 2).dot(4, 4, 'y').dot(5, 3, 'y'));
/** O diário aberto: linhas, corações e um segredo grifado. */
const openBook = piece('pRascrnw', 32, (g) => {
  g.rect(1, 7, 30, 20, 'p').rect(1, 25, 30, 2, 'R').rect(3, 5, 12, 19, 'a').rect(17, 5, 12, 19, 'a').rect(15, 6, 2, 19, 's');
  for (let y = 8; y < 21; y += 3) g.rect(5, y, y === 14 ? 5 : 8, 1, 'n').rect(19, y, y === 17 ? 4 : 8, 1, 'n');
  return g.rect(19, 13, 8, 3, 'r').rect(11, 19, 2, 2, 'r').rect(9, 19, 1, 1, 'r');
});
/** Lençol com furo para os olhos, e os óculos por cima. */
const ghost = piece('wsnNSc', 32, (g) => g.disc(16, 13, 11, 11, 'w').rect(5, 13, 23, 13, 'w').rect(24, 12, 4, 14, 's').rect(5, 26, 4, 3, 'w').rect(12, 26, 4, 3, 'w').rect(19, 26, 4, 3, 'w').rect(25, 26, 3, 2, 's').disc(11, 13, 4, 3.6, 'n').disc(21, 13, 4, 3.6, 'n').disc(11, 13, 2.6, 2.2, 'w').disc(21, 13, 2.6, 2.2, 'w').rect(15, 12, 2, 1, 'n').dot(11, 13, 'k').dot(21, 13, 'k').rect(14, 20, 4, 1, 'S'));
const plane = piece('wsSc', 32, (g) => {
  for (let x = 1; x <= 30; x++) {
    const top = Math.round(6 + ((x - 1) * 9) / 29);
    const fold = x < 10 ? 6 + Math.round((x - 1) * 1.1) : 15;
    g.rect(x, top, 1, Math.max(1, fold - top + 1), 'w').dot(x, top, 's');
    if (x >= 9 && x <= 28) g.rect(x, 16, 1, Math.max(1, Math.round((x < 13 ? (x - 8) * 1.9 : (29 - x) * 0.55))), x < 13 ? 's' : 'S');
  }
  return g.line(9, 15, 29, 15, 'S', 1).rect(12, 12, 8, 1, 'c');
});
/** Rosto de papel desenhado por ela: agora ele tem o que dizer. */
const doodle = piece('kr', 24, (g) => g.rect(7, 2, 1, 20, 'k').rect(15, 2, 1, 20, 'k').rect(1, 8, 21, 1, 'k').rect(1, 15, 21, 1, 'k').line(2, 3, 5, 6, 'r', 1).line(5, 3, 2, 6, 'r', 1).line(10, 10, 13, 13, 'r', 1).line(13, 10, 10, 13, 'r', 1).line(17, 17, 20, 20, 'r', 1).line(20, 17, 17, 20, 'r', 1));
const flowers = piece('eEprywRg', 32, (g) => {
  g.line(16, 31, 8, 13, 'e', 1).line(16, 31, 16, 9, 'E', 1).line(16, 31, 24, 13, 'e', 1).line(16, 25, 11, 21, 'E', 2).line(16, 26, 21, 21, 'e', 2);
  for (const [x, y, c, d] of [[8, 11, 'p', 'y'], [16, 7, 'r', 'g'], [24, 11, 'w', 'y']] as const) g.disc(x, y - 3, 2.4, 2.4, c).disc(x, y + 3, 2.4, 2.4, c).disc(x - 3, y, 2.4, 2.4, c).disc(x + 3, y, 2.4, 2.4, c).disc(x, y, 1.6, 1.6, d);
  return g;
});
/** A Aninha, sem fantasia: sete anos, maria-chiquinha e joelho ralado. */
const girl = piece('fFBrpnwRbs', 32, (g) => {
  g.rect(13, 24, 2, 6, 'f').rect(18, 24, 2, 6, 'f').rect(12, 29, 3, 2, 'r').rect(18, 29, 3, 2, 'r').dot(13, 26, 'R').rect(11, 17, 11, 5, 'p').rect(10, 21, 13, 4, 'p').rect(10, 24, 13, 1, 'R').rect(20, 17, 2, 7, 'R');
  g.rect(9, 17, 2, 6, 'f').rect(22, 17, 2, 6, 'F').rect(14, 17, 5, 1, 'w');
  g.disc(16, 9, 7.4, 7, 'B').disc(16, 11, 6, 5.4, 'f').rect(10, 6, 13, 2, 'B').rect(10, 7, 3, 2, 'B').disc(6, 11, 2.6, 3.6, 'B').disc(26, 11, 2.6, 3.6, 'B').rect(7, 8, 2, 2, 'r').rect(24, 8, 2, 2, 'r');
  g.rect(11, 10, 5, 4, 'n').rect(17, 10, 5, 4, 'n').rect(12, 11, 3, 2, 'w').rect(18, 11, 3, 2, 'w').rect(13, 11, 1, 2, 'k').rect(19, 11, 1, 2, 'k').dot(11, 14, 'b').dot(21, 14, 'b');
  return g.rect(14, 15, 5, 1, 'k').dot(15, 15, 'w').dot(17, 15, 'w');
});
/** A fantasia sem ninguém dentro. */
const costume = piece('eEawoBO', 32, (g) => g.disc(16, 25, 13, 5, 'e').rect(4, 27, 25, 3, 'E').disc(14, 25, 4, 2.4, 'a').disc(20, 19, 7, 5, 'e').rect(21, 11, 2, 5, 'o').rect(27, 14, 3, 2, 'O').disc(18, 17, 2, 2, 'w').disc(24, 18, 2, 2, 'w').dot(18, 18, 'k').dot(24, 19, 'k').rect(2, 24, 1, 3, 'w').rect(29, 24, 1, 3, 'w'));
const moustache = piece('nNr', 24, (g) => g.disc(8, 12, 4, 2.6, 'N').disc(16, 12, 4, 2.6, 'N').line(4, 12, 1, 8, 'N', 2).line(19, 12, 21, 8, 'N', 2).rect(6, 11, 4, 1, 'n'));

export const PIECES_2 = { paw, cooker, padlock, sheet, cloth, bandaid, box, shutBox, bowl, lid, key, openBook, ghost, plane, doodle, flowers, girl, costume, moustache } as const;

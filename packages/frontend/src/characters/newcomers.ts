/**
 * Os seis chefes da SPEC-030 §2.4, em 24×24: o Gato, a Panela, o Diário, o Branco, o Troféu e o
 * Bicho Ruim. Cada um tem parado, apanhando e usando o poder.
 */

import { Grid } from './grid';
import { palette } from './palette';
import { ROOKIES } from './newcomers-2';
import type { EnemyPose, Sprite } from './types';

type Draw = (pose: EnemyPose) => readonly string[];
const cross = (g: Grid, x: number, y: number, letter: string): Grid => g.dot(x - 1, y - 1, letter).dot(x + 1, y - 1, letter).dot(x, y, letter).dot(x - 1, y + 1, letter).dot(x + 1, y + 1, letter);
const drawn = (letters: string, draw: Draw): Sprite<EnemyPose> => ({ palette: palette(letters), poses: { idle: draw('idle'), hit: draw('hit'), cast: draw('cast') } });

/** Gato preto de rabo em pé, coleira e uma pata que não sossega. */
const cat: Draw = (pose) => {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  const cast = pose === 'cast';
  // Rabo: vara de pesca parado, escova de garrafa no susto.
  if (hurt) g.line(18, 19, 21, 9, 'N', 3).line(17, 12, 23, 10, 'N', 1).line(17, 15, 23, 13, 'N', 1).line(17, 8, 23, 7, 'N', 1);
  else g.line(17, 20, 21, 15, 'N', 2).line(21, 15, 21, 7, 'N', 2).line(21, 7, 18, 5, 'N', 2).dot(18, 4, 'n').dot(19, 5, 'n');
  g.disc(10, 17.5, 7, 5.4, 'N').rect(5, 20, 4, 3, 'N').rect(12, 20, 4, 3, 'N').disc(10, 18, 3, 3.6, 's').rect(9, 20, 3, 2, 'w');
  // Cabeça e orelhas.
  g.disc(10, 9.5, 7, 5.6, 'N').line(4, 7, 4, 2, 'N', 2).line(5, 6, 6, 4, 'N', 2).line(15, 7, 15, 2, 'N', 2).line(14, 6, 13, 4, 'N', 2).rect(5, 4, 1, 3, 'p').rect(15, 4, 1, 3, 'p');
  g.rect(6, 5, 3, 1, 'n').rect(12, 5, 3, 1, 'n').rect(4, 9, 1, 3, 'n');
  if (cast) g.line(3, 16, 1, 9, 'N', 3).disc(2, 7, 2.6, 2.6, 'N').rect(1, 6, 1, 2, 'p').rect(3, 6, 1, 2, 'p');
  else if (!hurt) g.rect(3, 19, 4, 4, 'N').rect(3, 22, 4, 1, 'n');
  g.outline();
  g.rect(5, 14, 11, 1, 'r').rect(9, 14, 3, 2, 'g').dot(10, 15, 'G');
  // Bigode, focinho e olhos de quem já sabe o que vai derrubar.
  g.rect(1, 11, 3, 1, 'w').rect(17, 11, 3, 1, 'w').rect(2, 13, 2, 1, 'w').rect(17, 13, 2, 1, 'w').rect(9, 11, 2, 1, 'p');
  if (hurt) return cross(cross(g, 7, 9, 'y'), 13, 9, 'y').rect(9, 12, 3, 2, 'k').rect(10, 13, 1, 1, 'r').rows;
  g.rect(5, 8, 4, 2, 'y').rect(6, 7, 2, 4, 'y').rect(11, 8, 4, 2, 'y').rect(12, 7, 2, 4, 'y').rect(cast ? 6 : 7, 7, cast ? 2 : 1, 4, 'k').rect(12, 7, cast ? 2 : 1, 4, 'k');
  if (!cast) g.rect(5, 7, 4, 1, 'N').rect(11, 7, 4, 1, 'N');
  return cast ? g.rect(8, 12, 4, 2, 'k').dot(8, 12, 'w').dot(11, 12, 'w').rows : g.dot(8, 12, 'k').dot(9, 12, 'k').dot(11, 12, 'k').dot(10, 13, 'k').rows;
};

/** Panela de pressão no limite: pino, tampa travada e cara de poucos amigos. */
const cooker: Draw = (pose) => {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  const cast = pose === 'cast';
  const up = cast ? -2 : hurt ? -1 : 0;
  g.rect(1, 12, 3, 3, 'B').rect(20, 12, 3, 3, 'B').rect(4, 9, 16, 12, 's').rect(5, 21, 14, 1, 'S').rect(17, 9, 3, 12, 'S').rect(5, 10, 1, 9, 'w');
  // Tampa, cabo e pino.
  g.rect(3, 7 + up, 18, 2, 'S').rect(5, 5 + up, 14, 2, 's').rect(6, 5 + up, 6, 1, 'w').rect(8, 3 + up, 8, 2, 'B').rect(11, 1 + up, 2, 3, 'r');
  if (hurt) g.rect(3, 8, 18, 1, '.');
  g.outline();
  // Vapor pelas beiradas.
  if (cast) g.rect(0, 4, 3, 2, 'w').rect(21, 4, 3, 2, 'w').dot(1, 3, 'c').dot(22, 3, 'c').rect(0, 8, 2, 2, 'c').rect(22, 8, 2, 2, 'c').rect(4, 7, 16, 1, 'y');
  if (cast) g.rect(5, 17, 14, 4, 'r').rect(5, 16, 14, 1, 'p');
  if (hurt) return cross(cross(g, 8, 13, 'k'), 15, 13, 'k').rect(9, 17, 6, 2, 'k').rect(10, 17, 4, 1, 'r').rows;
  g.rect(6, 12, 4, 3, 'w').rect(14, 12, 4, 3, 'w').rect(8, 12, 2, 3, 'k').rect(14, 12, 2, 3, 'k');
  g.line(6, 10, 10, 12, 'k', 1).line(17, 10, 13, 12, 'k', 1);
  if (cast) return g.rect(7, 16, 10, 4, 'k').rect(8, 17, 8, 2, 'y').rows;
  // Dentes travados, segurando a pressão.
  g.rect(8, 17, 8, 2, 'w').frame(7, 16, 10, 4, 'k');
  for (const x of [10, 12, 14]) g.rect(x, 17, 1, 2, 'k');
  return g.rows;
};

/** Diário de capa dura: o cadeado é a boca, e a boca não abre. */
const diary: Draw = (pose) => {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  const cast = pose === 'cast';
  g.rect(5, 2, 15, 20, 'a').rect(18, 3, 3, 18, 's').rect(4, 1, 15, 21, 'p').rect(4, 1, 3, 21, 'R').rect(16, 2, 3, 20, 'R').rect(8, 2, 7, 1, 'w');
  // Marcador de página para fora: a língua.
  g.rect(13, 21, 2, 3, 'e').frame(8, 4, 9, 4, 'g').rect(9, 5, 7, 2, 'a').rect(10, 5, 5, 1, 'n');
  // Pernas curtas de quem guarda segredo e não foge.
  g.rect(6, 22, 2, 1, 'k').rect(16, 22, 2, 1, 'k');
  if (cast) g.rect(0, 9, 3, 2, 's').rect(1, 11, 3, 2, 's').rect(20, 9, 3, 2, 's').rect(21, 11, 3, 2, 's');
  g.outline();
  g.rect(4, 14, 16, 2, 'O').rect(4, 14, 16, 1, 'o');
  if (hurt) {
    // A fechadura cedeu: dá para ler tudo.
    cross(cross(g, 9, 11, 'k'), 14, 11, 'k').rect(8, 16, 8, 5, 'g').rect(8, 20, 8, 1, 'G').rect(10, 13, 2, 3, 's').rect(13, 12, 2, 2, 's');
    return g.rect(10, 17, 4, 3, 'k').rect(11, 18, 2, 1, 'r').rows;
  }
  g.rect(8, 9, 4, 4, 'w').rect(13, 9, 4, 4, 'w').rect(cast ? 9 : 10, 10, 2, 3, 'k').rect(cast ? 14 : 13, 10, 2, 3, 'k');
  if (!cast) g.rect(8, 9, 4, 1, 'R').rect(13, 9, 4, 1, 'R');
  else g.line(8, 8, 11, 9, 'k', 1).line(16, 8, 13, 9, 'k', 1);
  g.rect(10, 12, 1, 3, 'S').rect(14, 12, 1, 3, 'S').rect(10, 13, 5, 1, 'S');
  g.rect(8, 15, 9, 6, 'g').rect(8, 20, 9, 1, 'G').rect(8, 15, 9, 1, 'y').frame(7, 14, 11, 8, 'k');
  return g.rect(12, 16, 1, 2, 'k').rect(cast ? 10 : 11, 18, cast ? 5 : 3, 1, 'k').rows;
};

/** O Branco: uma folha que esqueceu o que ia dizer. Flutua, e a barra desmancha. */
const blank: Draw = (pose) => {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  const cast = pose === 'cast';
  g.disc(12, 9, 8, 7.6, 'w').rect(4, 9, 17, 9, 'w');
  for (const [x, h] of [[4, 4], [7, 2], [10, 4], [13, 2], [16, 4], [19, 2]] as const) g.rect(x, 18, 2, h, 'w');
  g.rect(18, 8, 3, 10, 's').rect(17, 5, 2, 4, 's').rect(4, 17, 17, 1, 's');
  // Orelha de folha dobrada.
  g.line(15, 2, 20, 7, 'S', 2).rect(16, 5, 2, 2, 'a');
  if (cast) g.rect(0, 9, 4, 4, 'w').rect(1, 6, 3, 3, 'w').rect(21, 9, 3, 4, 'w').rect(21, 6, 2, 3, 'w');
  else g.rect(2, 12, 2, 4, 'w').rect(21, 12, 2, 4, 's');
  g.outline(hurt ? 'S' : 'k');
  // Linhas de caderno que já quase não se veem.
  if (!cast) for (const y of [15, 17]) g.rect(6, y, 11, 1, 'c');
  if (hurt) return cross(cross(g, 8, 9, 'k'), 15, 9, 'k').rect(10, 12, 4, 3, 'k').rect(11, 13, 2, 1, 's').rows;
  // Olhos fundos, sem nada dentro.
  g.disc(8, 9, 2.2, 2.8, 'k').disc(15, 9, 2.2, 2.8, 'k').dot(8, 8, 'S').dot(15, 8, 'S');
  if (cast) return g.disc(11.5, 15, 3, 3, 'k').disc(11.5, 15.4, 1.7, 1.7, 'S').rows;
  // Três pontinhos: ele jura que ia lembrar.
  return g.dot(9, 13, 'k').dot(12, 13, 'k').dot(15, 13, 'k').rows;
};

/** O Troféu: taça de lata banhada, óculos escuros e nenhuma dúvida sobre si. */
const cup: Draw = (pose) => {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  const cast = pose === 'cast';
  g.frame(1, 5, 5, 6, 'g').frame(18, 5, 5, 6, 'G').rect(1, 5, 2, 1, 'y');
  g.rect(4, 3, 16, 9, 'g').disc(12, 12, 7.4, 4.6, 'g').rect(16, 4, 4, 8, 'G').line(17, 13, 14, 16, 'G', 2).rect(3, 2, 18, 2, 'y').rect(5, 5, 1, 6, 'w').rect(6, 12, 1, 2, 'y');
  g.rect(11, 16, 3, 3, 'G').rect(8, 18, 9, 2, 'g').rect(6, 20, 13, 3, 'O').rect(6, 20, 13, 1, 'o').rect(10, 21, 5, 1, 'y');
  if (hurt) g.line(20, 2, 22, 4, 'G', 1).rect(9, 2, 2, 2, '.');
  g.outline();
  if (hurt) {
    // Amassado, e por baixo do dourado é lata.
    g.rect(8, 11, 3, 2, 'S').rect(15, 5, 2, 3, 'S').dot(8, 11, 's');
    return cross(cross(g, 8, 7, 'k'), 14, 7, 'k').rect(9, 12, 6, 1, 'k').dot(8, 13, 'k').dot(15, 13, 'k').rows;
  }
  g.rect(5, 6, 14, 1, 'k').rect(6, 6, 5, 4, 'k').rect(13, 6, 5, 4, 'k').dot(7, 7, 'w').dot(8, 7, 'S').dot(14, 7, 'w').dot(15, 7, 'S');
  if (cast) {
    g.rect(8, 11, 8, 3, 'k').rect(9, 11, 6, 2, 'w').rect(8, 11, 1, 1, 'g').rect(15, 11, 1, 1, 'g');
    for (const [x, y] of [[2, 1], [21, 14]] as const) g.rect(x - 1, y, 3, 1, 'w').rect(x, y - 1, 1, 3, 'w');
    return g.rows;
  }
  return g.line(9, 12, 14, 12, 'k', 1).dot(15, 11, 'k').dot(10, 13, 'w').rows;
};

/**
 * O Bicho Ruim: uma menina de sete anos numa fantasia de papelão e feltro. Os olhos do monstro são
 * botões; os dela estão logo embaixo, de óculos, e não estão com medo nenhum.
 */
const beast: Draw = (pose) => {
  const g = new Grid(24);
  const hurt = pose === 'hit';
  const cast = pose === 'cast';
  // Corpo de feltro, barriga de lençol e pés.
  g.disc(12, 18, 7, 5, 'e').rect(6, 18, 13, 4, 'e').disc(12, 18.5, 3.6, 3.4, 'a').rect(6, 22, 4, 1, 'E').rect(14, 22, 4, 1, 'E').rect(17, 15, 2, 6, 'E');
  // Garras de cartolina.
  const [ay, by] = cast ? [6, 6] : hurt ? [17, 11] : [14, 14];
  g.line(5, 16, 2, ay + 2, 'e', 2).line(18, 16, 20, by + 2, 'E', 2);
  for (const d of [0, 2]) g.rect(1 + d, ay, 1, 2, 'w').rect(20 + d, by, 1, 2, 'w');
  // Capuz com chifres de rolo de papel e olhos de botão.
  const tilt = hurt ? 2 : 0;
  g.disc(12, 8.5, 8, 7, 'e').rect(17, 6, 2, 7, 'E').rect(5 + tilt, 0, 2, 4, 'o').rect(17 + (hurt ? 1 : 0), 0, 2, 4, 'O').rect(5 + tilt, 0, 2, 1, 'w').rect(17 + (hurt ? 1 : 0), 0, 2, 1, 'w');
  g.disc(8, 4.4, 1.8, 1.8, 'w').disc(15.6, 4.4, 1.8, 1.8, 'w').rect(hurt ? 7 : 8, 4, 1, 1, 'k').rect(hurt ? 16 : 15, 4, 1, 1, 'k');
  // Boca do monstro: a janela por onde ela olha.
  g.disc(12, 10.5, 5.8, 4.4, 'k').disc(12, 10.8, 4.8, 3.6, 'f').rect(8, 7, 9, 1, 'B').rect(7, 8, 2, 4, 'B').rect(15, 8, 2, 4, 'B').rect(9, 7, 7, 1, 'B');
  for (const x of [7, 10, 13, 16]) g.rect(x, 6, 1, 2, 'w');
  // Marias-chiquinhas escapando do capuz.
  g.rect(2, 11, 3, 3, 'B').rect(19, 11, 3, 3, 'B').dot(4, 10, 'r').dot(19, 10, 'r');
  g.outline();
  if (hurt) return cross(cross(g, 10, 10, 'k'), 14, 10, 'k').rect(11, 13, 3, 2, 'k').dot(8, 12, 'c').rows;
  g.rect(8, 9, 4, 3, 'n').rect(13, 9, 4, 3, 'n').rect(9, 10, 2, 1, 'w').rect(14, 10, 2, 1, 'w').dot(cast ? 10 : 9, 10, 'k').dot(cast ? 15 : 14, 10, 'k');
  g.dot(8, 12, 'b').dot(16, 12, 'b');
  // Janelinha no lugar do dente.
  return cast ? g.rect(10, 12, 5, 3, 'k').rect(10, 12, 5, 1, 'w').dot(12, 12, 'k').rect(11, 14, 3, 1, 'r').rows : g.rect(10, 13, 5, 1, 'k').dot(11, 13, 'w').dot(13, 13, 'w').rows;
};

export const NEWCOMERS = {
  gato: drawn('kNnpswrgGy', cat),
  panela: drawn('ksSwBrypc', cooker),
  diario: drawn('kapRsSwgGynoOer', diary),
  branco: drawn('kwsSac', blank),
  trofeu: drawn('kgGywsSoO', cup),
  bicho: drawn('keEawoOBfrnbc', beast),
  ...ROOKIES,
} as const;

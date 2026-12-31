/**
 * Os cinco chefes da SPEC-039, em 24×24: o Ioiô, a Meia sem Par, o Chiclete, a Sombra e o Ferro de
 * Passar. Cada um tem parado, apanhando e usando o poder.
 */

import { Grid } from './grid';
import { HERO } from './hero';
import { palette } from './palette';
import type { EnemyPose, Sprite } from './types';

type Draw = (pose: EnemyPose) => readonly string[];
const cross = (g: Grid, x: number, y: number, letter = 'k'): Grid => g.dot(x - 1, y - 1, letter).dot(x + 1, y - 1, letter).dot(x, y, letter).dot(x - 1, y + 1, letter).dot(x + 1, y + 1, letter);
const drawn = (letters: string, draw: Draw): Sprite<EnemyPose> => ({ palette: palette(letters), poses: { idle: draw('idle'), hit: draw('hit'), cast: draw('cast') } });

/** Ioiô de madeira: o barbante sai da cabeça, com o laço do dedo na ponta, e ele usa luva e tênis. */
const yoyo: Draw = (pose) => {
  const g = new Grid(24);
  const [hurt, cast] = [pose === 'hit', pose === 'cast'];
  // Barbante e laço: em pé, esticado no golpe, embolado no susto.
  if (hurt) g.line(12, 5, 16, 1, 'w').line(16, 1, 20, 4, 'w').line(20, 4, 17, 6, 'w').line(17, 6, 21, 8, 'w');
  else if (cast) g.rect(12, 0, 1, 5, 'w');
  else g.line(12, 5, 12, 3, 'w').frame(11, 0, 4, 4, 'w');
  g.rect(7, 21, 4, 2, 'n').rect(14, 21, 4, 2, 'n').rect(6, 22, 5, 1, 'w').rect(14, 22, 5, 1, 'w');
  if (cast) g.rect(0, 6, 3, 3, 'w').rect(21, 6, 3, 3, 'w').line(2, 8, 4, 10, 'w').line(21, 8, 19, 10, 'w');
  else g.rect(1, 14, 3, 3, 'w').rect(20, hurt ? 10 : 14, 3, 3, 'w');
  g.disc(12, 13, 8.4, 8.2, 'r').disc(13, 14, 7.4, 7.2, 'R').disc(12, 13, 7.4, 7.2, 'r');
  // Friso de creme: parado são dois anéis; girando, vira hélice.
  if (cast) g.line(5, 8, 9, 11, 'y', 2).line(19, 17, 15, 15, 'y', 2).line(7, 18, 10, 16, 'y', 2).line(17, 7, 14, 10, 'y', 2);
  g.disc(12, 13, 6, 5.8, 'g').disc(12, 13, 5.2, 5, 'a');
  g.outline();
  g.rect(6, 7, 2, 1, 'p').dot(5, 8, 'p').dot(18, 18, 'k');
  if (hurt) return cross(cross(g, 10, 12), 15, 12).rect(11, 16, 4, 1, 'k').dot(10, 17, 'k').dot(15, 17, 'k').rows;
  g.rect(9, 11, 2, 3, 'k').rect(14, 11, 2, 3, 'k').dot(9, 11, 'w').dot(14, 11, 'w').dot(8, 14, 'p').dot(17, 14, 'p');
  if (cast) return g.rect(10, 15, 6, 3, 'k').rect(11, 16, 4, 2, 'r').rows;
  return g.line(8, 10, 10, 9, 'k').line(14, 10, 16, 9, 'k').rect(10, 15, 6, 1, 'k').rect(12, 16, 3, 2, 'r').dot(16, 14, 'k').rows;
};

/** Meia de listras feita fantoche: um botão de cada cor, remendo e a boca na dobra da ponta. */
const sock: Draw = (pose) => {
  const g = new Grid(24);
  const [hurt, cast] = [pose === 'hit', pose === 'cast'];
  // Cano com listras, elástico embaixo e calcanhar.
  g.rect(9, 9, 9, 13, 'w');
  for (const [y, c] of [[10, 'c'], [13, 'p'], [16, 'c'], [19, 'p']] as const) g.rect(9, y, 9, 2, c);
  g.rect(15, 9, 3, 13, 's').rect(15, 10, 3, 2, 'C').rect(15, 13, 3, 2, 'R').rect(15, 16, 3, 2, 'C').rect(15, 19, 3, 2, 'R');
  g.rect(8, 21, 11, 2, 'e').rect(8, 22, 11, 1, 'E');
  for (const x of [10, 13, 16]) g.dot(x, 21, 'w');
  const up = cast ? -1 : 0;
  g.disc(16.5, 6 + up, 4.4, 5, 'e').disc(12, 6 + up, 6.4, 5, 'w').rect(8, 2 + up, 3, 9, 'p').rect(12, 1 + up, 2, 10, 'c').rect(18, 6 + up, 3, 4, 'E');
  // A ponta do pé é o focinho; a boca abre na dobra.
  if (cast) g.rect(1, 1, 8, 4, 'e').rect(2, 9, 8, 4, 'E').rect(3, 5, 6, 4, 'r').rect(2, 5, 2, 3, 'R');
  else g.disc(5, 7, 4, 4, 'e').rect(1, 9, 8, 2, 'E');
  if (hurt) g.line(18, 2, 22, 0, 'p').line(18, 4, 23, 5, 'c').line(17, 1, 18, 0, 'w');
  g.outline();
  if (cast) g.rect(3, 6, 5, 1, 'r').rect(4, 7, 4, 1, 'p').rect(3, 5, 6, 1, 'k');
  else g.rect(1, 8, 7, 1, 'k').dot(8, 7, 'k');
  // O calcanhar, gasto de tanto procurar.
  g.rect(16, 11, 2, 4, 'e').rect(17, 11, 1, 4, 'E');
  // Remendo xadrez costurado às pressas.
  g.rect(11, 16, 4, 4, 'g').dot(11, 16, 'k').dot(14, 16, 'k').dot(11, 19, 'k').dot(14, 19, 'k').rect(12, 17, 2, 2, 'y');
  if (hurt) return cross(cross(g, 8, 4), 14, 4).rect(3, 8, 3, 2, 'k').dot(4, 9, 'r').rows;
  g.disc(8, 4 + up, 2.3, 2.3, 'k').disc(8, 4 + up, 1.5, 1.5, 'n').disc(14, 4 + up, 2.6, 2.6, 'k').disc(14, 4 + up, 1.9, 1.9, 'g');
  return g.dot(7, 4 + up, 'w').dot(9, 4 + up, 'w').dot(13, 4 + up, 'k').dot(15, 4 + up, 'k').rows;
};

/** Chiclete mascado: poça cor-de-rosa com chapéu de papel prateado; no golpe, faz bola. */
const gum: Draw = (pose) => {
  const g = new Grid(24);
  const [hurt, cast] = [pose === 'hit', pose === 'cast'];
  g.disc(12, 14, 7.4, 7, 'p').rect(4, 17, 17, 5, 'p').rect(2, 20, 21, 3, 'p').rect(17, 10, 3, 11, 'R').rect(4, 22, 18, 1, 'R');
  // Fios grudados no chão e nas mãos.
  if (hurt) g.line(5, 14, 0, 8, 'p', 2).line(18, 14, 22, 6, 'p', 2).rect(0, 6, 3, 3, 'p').rect(21, 4, 3, 3, 'p').rect(9, 21, 2, 2, '.').rect(15, 21, 2, 2, '.');
  else g.line(5, 15, 2, 12, 'p', 2).line(19, 15, 21, 12, 'R', 2);
  // Embalagem de chapéu, torcida nas pontas.
  const t = hurt ? -1 : 0;
  g.rect(8, 3 + t, 9, 5, 's').rect(8, 3 + t, 9, 1, 'w').rect(15, 4 + t, 2, 4, 'S').rect(9, 5 + t, 6, 2, 'r').line(4, 3 + t, 4, 7 + t, 's', 2).rect(6, 5 + t, 2, 1, 's').line(19, 3 + t, 19, 7 + t, 'S', 2).rect(17, 5 + t, 2, 1, 'S');
  g.outline();
  g.rect(7, 10, 2, 1, 'w').rect(6, 11, 1, 2, 'w').rect(5, 19, 2, 1, 'w');
  if (hurt) return cross(cross(g, 9, 12), 15, 12).rect(10, 16, 5, 3, 'k').rect(11, 17, 3, 2, 'r').rows;
  if (cast) {
    // Olhos vesgos na bola, que cresce na frente do rosto.
    g.rect(7, 10, 3, 3, 'w').rect(14, 10, 3, 3, 'w').rect(9, 11, 1, 2, 'k').rect(14, 11, 1, 2, 'k');
    return g.disc(12, 17, 7.4, 6.7, 'k').disc(12, 17, 6.3, 5.6, 'p').disc(13, 18, 4.9, 4.2, 'b').disc(12, 17, 4.9, 4.2, 'p').rect(8, 13, 3, 1, 'w').rect(7, 14, 1, 3, 'w').rows;
  }
  g.rect(8, 11, 3, 3, 'w').rect(14, 11, 3, 3, 'w').rect(9, 12, 2, 2, 'k').rect(14, 12, 2, 2, 'k').line(7, 9, 10, 10, 'k').line(17, 9, 14, 10, 'k');
  // Mascando de lado.
  return g.rect(9, 17, 7, 1, 'k').rect(14, 16, 2, 1, 'k').rect(15, 17, 2, 2, 'b').dot(11, 18, 'w').rows;
};

/** O contorno da Dona Ana, mas dono de si: a luz pega a beirada, e só os óculos acendem. */
const shadow: Draw = (pose) => {
  const g = new Grid(24);
  const [hurt, cast] = [pose === 'hit', pose === 'cast'];
  const rows = HERO.poses[hurt ? 'hurt' : 'calm'];
  const solid = (x: number, y: number): boolean => (rows[y]?.[x] ?? '.') !== '.';
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    if (!solid(x, y)) continue;
    // A cor corre do azul, no alto, ao violeta quente, no pé: sombra nenhuma é preta.
    const depth = y < 6 ? 'N' : y < 15 ? 'n' : 'L';
    g.dot(x, y, !solid(x - 1, y) || !solid(x, y - 1) ? 'l' : !solid(x + 1, y) ? 'N' : depth);
  }
  // Os pés desmancham no chão, como toda sombra comprida.
  for (let x = 1; x < 23; x++) if (((x * 7) % 5) < 2) g.dot(x, 23, '.').dot(x, 22, x % 2 === 0 ? '.' : 'L');
  if (cast) for (const [x, s] of [[1, 1], [22, -1]] as const) g.line(x + s * 3, 17, x, 11, 'n', 2).line(x, 11, x - s, 7, 'l').line(x + s, 11, x + s, 6, 'l').line(x + s * 2, 11, x + s * 3, 7, 'l');
  g.outline('N');
  if (hurt) return g.rect(5, 9, 5, 1, 'y').rect(13, 9, 5, 1, 'y').rect(10, 15, 4, 2, 'y').rows;
  for (const x of [5, 13]) g.frame(x, 8, 6, 5, 'y').rect(x + 1, 9, 4, 3, 'N').rect(x + (cast ? 2 : 3), cast ? 9 : 10, 2, cast ? 3 : 1, cast ? 'p' : 'w');
  g.rect(11, 9, 2, 1, 'y');
  return cast ? g.rect(7, 15, 10, 4, 'N').rect(8, 15, 8, 1, 'y').dot(8, 16, 'y').dot(10, 16, 'y').dot(13, 16, 'y').dot(15, 16, 'y').rect(9, 18, 6, 1, 'p').rows : g.rect(8, 16, 7, 1, 'y').dot(15, 15, 'y').rows;
};

/** O ferro que ela foi buscar no sótão: esmalte vermelho, cabo de madeira, fio de pano e sola em brasa. */
const iron: Draw = (pose) => {
  const g = new Grid(24);
  const [hurt, cast] = [pose === 'hit', pose === 'cast'];
  const up = cast ? -1 : 0;
  // Fio de pano listrado, saindo de trás.
  if (hurt) g.line(20, 7, 23, 3, 'o', 1).line(23, 3, 20, 0, 'o', 1);
  else g.line(20, 7, 23, 9, 'o', 1).line(23, 9, 22, 14, 'o', 1).line(22, 14, 23, 17, 'o', 1);
  // Cabo.
  g.rect(8, 2 + up, 12, 3, 'o').rect(8, 4 + up, 12, 1, 'O').rect(9, 2 + up, 7, 1, 'w').rect(9, 4 + up, 2, 5, 'S').rect(17, 4 + up, 2, 5, 'S');
  // Casco: bico para a esquerda, costas retas.
  for (let y = 0; y < 9; y++) g.rect(8 - Math.round(y * 0.8), 8 + y + up, 13 + Math.round(y * 0.8), 1, 'r').rect(18, 8 + y + up, 3, 1, 'R');
  g.rect(8, 8 + up, 9, 1, 'p');
  // Sola.
  g.rect(0, 17 + up, 22, 3, cast ? 'g' : 's').rect(0, 19 + up, 22, 1, cast ? 'r' : 'S');
  if (cast) g.rect(1, 17 + up, 20, 1, 'y').rect(2, 21, 3, 2, 'w').rect(8, 21, 4, 2, 'w').rect(15, 21, 3, 2, 'w');
  else g.rect(4, 20, 3, 3, 'k').rect(15, 20, 3, 3, 'k').rect(3, 22, 4, 1, 'B').rect(14, 22, 4, 1, 'B');
  if (hurt) g.rect(7, 17, 2, 2, '.').rect(14, 18, 2, 2, '.');
  g.outline();
  // Botão de temperatura: marca o humor.
  g.disc(18, 12 + up, 2, 2, 'w').line(18, 12 + up, cast ? 19 : 17, 11 + up, 'r');
  if (hurt) return cross(cross(g, 7, 11), 13, 11).rect(7, 14, 6, 2, 'k').rect(8, 15, 4, 1, 'w').rows;
  g.rect(5, 10 + up, 4, 3, 'w').rect(11, 10 + up, 4, 3, 'w').rect(6, 11 + up, 2, 2, 'k').rect(12, 11 + up, 2, 2, 'k').line(4, 9 + up, 8, 10 + up, 'k').line(15, 9 + up, 11, 10 + up, 'k');
  if (cast) return g.rect(6, 14 + up, 8, 3, 'k').rect(7, 14 + up, 6, 1, 'w').rect(8, 16 + up, 4, 1, 'y').rows;
  return g.rect(6, 15, 7, 1, 'k').dot(5, 14, 'k').rect(8, 14, 3, 1, 'p').rows;
};

export const ROOKIES = {
  ioio: drawn('krRwnygapp', yoyo),
  meia: drawn('kwcpsCReErgynE', sock),
  chiclete: drawn('kpRsSwrb', gum),
  sombra: drawn('kNnLlywp', shadow),
  ferro: drawn('koOwSsrRpgyB', iron),
} as const;

/** Relíquias e técnicas da SPEC-030 em 16×16, feitas na prancheta. */

import { Grid } from '../characters/grid';
import { palette } from '../characters/palette';
import type { ItemSprite } from './item';

const icon = (letters: string, draw: (g: Grid) => Grid): ItemSprite => ({ palette: palette(`k${letters}`), poses: { item: draw(new Grid(16)).outline().rows } });

export const RELICS_3 = {
  // Folha azul-escura por cima da branca, com a ponta virada.
  carbono: icon('wsnNcl', (g) => g.rect(4, 4, 10, 11, 'w').rect(13, 5, 1, 10, 's').rect(6, 11, 6, 1, 'c').rect(6, 13, 5, 1, 'c').rect(1, 1, 10, 9, 'N').rect(2, 2, 8, 1, 'n').line(4, 4, 7, 7, 'l', 1).line(7, 4, 4, 7, 'l', 1).rect(9, 8, 2, 2, 'n').dot(10, 9, '.')),
  compasso: icon('gGsSro', (g) => g.rect(7, 1, 2, 3, 'g').line(7, 4, 3, 13, 's', 2).line(8, 4, 11, 12, 'S', 2).dot(3, 14, 'k').rect(11, 12, 3, 2, 'o').dot(13, 14, 'r').rect(6, 4, 4, 2, 'G').rect(6, 9, 4, 1, 'g')),
  tesoura: icon('sSrRw', (g) => g.line(6, 9, 11, 1, 's', 2).line(8, 9, 4, 1, 'S', 2).disc(4, 12, 2.6, 2.6, 'r').disc(4, 12, 1, 1, '.').disc(11.5, 12, 2.6, 2.6, 'r').disc(11.5, 12, 1, 1, '.').dot(7, 8, 'w').dot(11, 2, 'w')),
  matamoscas: icon('eEoBNr', (g) => {
    g.rect(1, 1, 9, 9, 'e').line(9, 9, 14, 14, 'o', 1).line(10, 9, 14, 13, 'B', 1);
    for (let y = 2; y < 9; y += 2) for (let x = 2; x < 9; x += 2) g.dot(x, y, 'E');
    return g.rect(4, 5, 3, 2, 'N').dot(4, 4, 'r').dot(6, 4, 'r');
  }),
  caneta: icon('rRwsG', (g) => g.line(4, 10, 11, 3, 'r', 3).line(5, 11, 12, 4, 'R', 1).rect(11, 1, 3, 3, 'G').line(2, 13, 4, 11, 's', 2).dot(1, 14, 'r').line(6, 7, 10, 3, 'w', 1).rect(6, 14, 8, 1, 'r')),
  rabisco: icon('lLawr', (g) => g.rect(1, 1, 14, 13, 'a').line(3, 4, 12, 3, 'l', 1).line(12, 3, 3, 7, 'l', 1).line(3, 7, 12, 6, 'L', 1).line(12, 6, 4, 10, 'l', 1).line(4, 10, 12, 9, 'L', 1).line(12, 9, 6, 12, 'l', 1).rect(3, 5, 2, 1, 'L').line(1, 1, 1, 13, 'r', 1)),
} as const;

export const TECHNIQUES_3 = {
  lock: icon('gGysS', (g) => g.disc(7.5, 5, 4, 4.4, 's').disc(7.5, 5, 2.2, 2.8, '.').rect(3, 5, 2, 3, 's').rect(10, 5, 2, 3, 'S').rect(2, 7, 12, 7, 'g').rect(2, 12, 12, 2, 'G').rect(2, 7, 12, 1, 'y').rect(7, 9, 2, 2, 'k').dot(7, 11, 'k')),
  // Bombinha de festa junina: vermelha, de pavio aceso.
  bomb: icon('rRgywo', (g) => g.line(3, 11, 9, 5, 'r', 4).line(4, 12, 10, 6, 'R', 2).line(3, 10, 5, 12, 'g', 1).line(9, 4, 12, 7, 'g', 1).line(12, 4, 14, 2, 'o', 1).disc(14, 1.4, 1, 1, 'y').dot(12, 1, 'g').line(6, 7, 8, 5, 'w', 1)),
} as const;

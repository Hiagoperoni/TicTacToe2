/**
 * O lugar de cada chefe (SPEC-040 §2.1): a mesma ficha desenha a ilha no mapa e a mesa da luta. Tudo
 * são dados; quem desenha é `place-art.ts`. Chefe novo ganha lugar preenchendo uma linha daqui.
 */

import type { CSSProperties } from 'react';
import type { EnemyId } from '@ttt/shared/contracts';
import { PIECES } from '../../battle/fx/set-pieces';
import { PIECES_2 } from '../../battle/fx/set-pieces-2';
import { PIECES_3 } from '../../battle/fx/set-pieces-3';
import { PIECES_4 } from '../../battle/fx/set-pieces-4';
import { TOOLS } from '../../battle/fx/tools';
import { DECOR, type Decor } from './decor';
import type { Color } from '../palette';

/** Contorno da ilha: gota, engrenagem, cartão, nuvem ou caco. */
export type Coast = 'blob' | 'gear' | 'card' | 'cloud' | 'shard';

/** Estampa do chão: um desenhinho repetido a cada `every`, com `shift` por fileira. `1` e `2` são as cores de `marks`. */
export interface Print {
  readonly tile: readonly string[];
  readonly every: readonly [x: number, y: number];
  readonly shift: number;
}

export interface Place {
  readonly coast: Coast;
  /** Chão, beirada, barranco e espuma. */
  readonly land: readonly [top: Color, edge: Color, side: Color, foam: Color];
  readonly print: Print;
  readonly marks: readonly [Color, Color];
  /** Trilha: tem de aparecer sobre o chão. */
  readonly trail: Color;
  readonly sea: readonly [deep: Color, haze: Color, crest: Color, glint: Color];
  /** Parede, junta, tampo e veio da mesa em que se luta, de dia. */
  readonly table: readonly [wall: Color, seam: Color, top: Color, groove: Color];
  /** Margem do tabuleiro: cor e luz de cima. */
  readonly frame: readonly [Color, Color];
  /** O maior primeiro. */
  readonly decor: readonly [landmark: Decor, ...rest: Decor[]];
}

const print = (every: readonly [number, number], shift: number, ...tile: string[]): Print => ({ every, shift, tile });
const RULED = print([4, 9], 0, '1111');
const GRASS = print([13, 9], 5, '1.1', '.1.');

export const PLACES: Readonly<Record<EnemyId, Place>> = {
  // Ilha das Aparas: papel pautado e lápis plantados.
  aprendiz: { coast: 'blob', land: ['paper', 'gold', 'gold2', 'glow'], print: RULED, marks: ['rule', 'wood'], trail: 'brown', sea: ['ink', 'night2', 'night4', 'night3'], table: ['glow', 'gold', 'wood', 'gold2'], frame: ['gold2', 'gold'], decor: [PIECES.sharpener, DECOR.stub, DECOR.shaving, DECOR.stub] },
  // Campo de tulipas, com vento.
  moinho: { coast: 'blob', land: ['green', 'green2', 'brown', 'sky'], print: GRASS, marks: ['green2', 'glow'], trail: 'glow', sea: ['navy', 'sky2', 'sky', 'sky2'], table: ['sky', 'sky2', 'green', 'green2'], frame: ['brown', 'wood2'], decor: [DECOR.tulip, DECOR.tulip, DECOR.bush, DECOR.tulip] },
  // Cofre com vista para o mar de dívidas.
  agiota: { coast: 'card', land: ['green2', 'gold', 'gold2', 'green'], print: print([15, 11], 7, '.111.', '1.2.1', '1.2.1', '.111.'), marks: ['green', 'gold'], trail: 'glow', sea: ['brown3', 'brown2', 'gold2', 'brown'], table: ['green2', 'ink', 'brown', 'brown2'], frame: ['gold2', 'gold'], decor: [PIECES.safe, DECOR.coins, DECOR.purse, DECOR.coins] },
  // Engrenagem que nunca para.
  apressado: { coast: 'gear', land: ['silver', 'gold', 'gold2', 'sky2'], print: print([19, 13], 9, '..1..', '.....', '1.22.', '..2..', '..1..'), marks: ['silver2', 'red'], trail: 'navy', sea: ['navy2', 'navy', 'sky2', 'navy'], table: ['sky2', 'navy', 'silver2', 'navy'], frame: ['navy2', 'navy'], decor: [PIECES_4.gear, DECOR.bell, PIECES_4.key, DECOR.bell] },
  // Lago de vidro: o mar e o chão se copiam.
  espelho: { coast: 'shard', land: ['sky', 'white', 'sky2', 'white'], print: print([21, 12], 6, '....1', '...1.', '2.1..', '.1...', '1....'), marks: ['white', 'sky2'], trail: 'navy', sea: ['sky2', 'navy', 'sky', 'white'], table: ['lilac', 'lilac2', 'sky2', 'sky'], frame: ['gold2', 'gold'], decor: [DECOR.crystal, DECOR.crystal, DECOR.crystal, DECOR.crystal] },
  // Gaveta de lã, já com furos.
  traca: { coast: 'cloud', land: ['wood', 'paper2', 'brown', 'wood2'], print: print([17, 12], 8, '.111.', '12221', '12221', '.111.'), marks: ['wood2', 'brown3'], trail: 'brown2', sea: ['brown3', 'brown2', 'brown', 'brown2'], table: ['brown', 'brown2', 'paper3', 'brown'], frame: ['brown', 'wood2'], decor: [PIECES.lamp, DECOR.mothball, DECOR.button, DECOR.mothball] },
  // Envelope de ultramar.
  carteiro: { coast: 'card', land: ['paper', 'red', 'navy', 'sky'], print: print([23, 15], 11, '2222', '2112', '2112', '2222'), marks: ['sky2', 'rule'], trail: 'red2', sea: ['navy', 'sky2', 'sky', 'navy2'], table: ['sky', 'rule', 'wood', 'red2'], frame: ['navy', 'sky2'], decor: [PIECES.mailbox, DECOR.letter, DECOR.signpost, DECOR.letter] },
  // Lousa com a lição de ontem.
  professora: { coast: 'card', land: ['green2', 'wood', 'wood2', 'green'], print: print([19, 13], 8, '1.1.2.', '.1.222', '1.1.2.'), marks: ['green', 'silver2'], trail: 'white', sea: ['brown2', 'brown', 'wood2', 'brown'], table: ['green2', 'green', 'wood', 'wood2'], frame: ['red2', 'red'], decor: [PIECES.dunce, DECOR.apple, DECOR.chalk, DECOR.apple] },
  // Manuscrito cercado de tinta.
  autor: { coast: 'blob', land: ['paper1', 'lilac', 'lilac2', 'lilac'], print: print([22, 8], 5, '11111.111.1111'), marks: ['paper2', 'lilac'], trail: 'lilac2', sea: ['night0', 'night1', 'lilac2', 'night3'], table: ['night5', 'night4', 'brown2', 'brown3'], frame: ['lilac2', 'lilac'], decor: [PIECES.paperball, DECOR.quill, DECOR.sheet, DECOR.quill] },
  // Tapete da sala, à noite. É dele.
  gato: { coast: 'cloud', land: ['navy', 'pink', 'red2', 'navy'], print: print([18, 13], 9, '.1.1.', '.....', '1.2.1', '.222.'), marks: ['navy2', 'navy2'], trail: 'glow', sea: ['night1', 'night2', 'night4', 'night3'], table: ['navy2', 'ink', 'navy', 'navy2'], frame: ['red2', 'pink'], decor: [PIECES_2.box, TOOLS.yarn, DECOR.fish, DECOR.fish] },
  // Fogão ladrilhado, aceso embaixo.
  panela: { coast: 'card', land: ['paper1', 'silver2', 'red2', 'gold'], print: print([14, 14], 0, '1111111', '1111111', '1111111', '1111111', '1111111', '1111111', '1111111', '.......2222222', '.......2222222', '.......2222222', '.......2222222', '.......2222222', '.......2222222', '.......2222222'), marks: ['margin', 'margin'], trail: 'red2', sea: ['red2', 'red', 'gold', 'red'], table: ['margin', 'blush', 'silver2', 'red2'], frame: ['red2', 'red'], decor: [PIECES_2.cooker, DECOR.pepper, DECOR.puff, DECOR.pepper] },
  // Segredos em papel cor-de-rosa.
  diario: { coast: 'cloud', land: ['pink', 'red2', 'red2', 'blush'], print: print([15, 11], 7, '1.1', '111', '.1.'), marks: ['blush', 'red'], trail: 'red2', sea: ['lilac2', 'lilac', 'pink', 'lilac'], table: ['pink', 'blush', 'margin', 'red2'], frame: ['red2', 'pink'], decor: [TOOLS.padlock, DECOR.heart, PIECES_2.key, DECOR.heart] },
  // Nada. Nem o mapa lembra.
  branco: { coast: 'blob', land: ['white', 'silver', 'silver2', 'silver'], print: print([37, 23], 17, '.1.', '1.1', '..1', '.1.', '...', '.1.'), marks: ['silver', 'silver'], trail: 'silver2', sea: ['silver', 'white', 'silver2', 'white'], table: ['white', 'silver', 'silver', 'silver2'], frame: ['silver2', 'silver'], decor: [DECOR.sheet, DECOR.sheet, DECOR.sheet, DECOR.sheet] },
  // Pódio, tapete vermelho e confete de 1987.
  trofeu: { coast: 'gear', land: ['red2', 'gold', 'gold2', 'glow'], print: print([13, 11], 6, '1..', '...', '..2'), marks: ['gold', 'pink'], trail: 'glow', sea: ['brown2', 'gold2', 'gold', 'brown'], table: ['red2', 'gold2', 'wood', 'gold2'], frame: ['gold2', 'glow'], decor: [DECOR.medal, DECOR.star, DECOR.medal, DECOR.star] },
  // Desenho de criança, com força no giz.
  bicho: { coast: 'cloud', land: ['green', 'green2', 'brown', 'glow'], print: print([20, 10], 9, '1.....1', '.1.1.1.', '..1.1..'), marks: ['green2', 'glow'], trail: 'glow', sea: ['sky2', 'sky', 'white', 'navy'], table: ['sky', 'white', 'green', 'glow'], frame: ['green2', 'green'], decor: [DECOR.sun, DECOR.crayon, DECOR.daisy, DECOR.daisy] },
  // Rodas dentro de rodas, presas por um fio.
  ioio: { coast: 'blob', land: ['glow', 'red', 'red2', 'gold'], print: print([20, 15], 10, '..11..', '.1..1.', '1.22.1', '1.22.1', '.1..1.', '..11..'), marks: ['gold', 'red'], trail: 'red2', sea: ['red2', 'brown2', 'gold', 'red'], table: ['gold', 'gold2', 'wood', 'red'], frame: ['red2', 'red'], decor: [PIECES_3.yoyo, DECOR.top, DECOR.top, DECOR.top] },
  // Tricô listrado, só um pé.
  meia: { coast: 'cloud', land: ['paper', 'green', 'green2', 'sky'], print: print([6, 12], 0, '1....1', '.1..1.', '..11..', '......', '......', '......', '2....2', '.2..2.', '..22..'), marks: ['pink', 'sky2'], trail: 'green2', sea: ['green2', 'green', 'sky', 'green'], table: ['sky', 'sky2', 'margin', 'green2'], frame: ['green2', 'green'], decor: [PIECES_3.peg, DECOR.spool, DECOR.button, DECOR.spool] },
  // Embaixo da carteira: rosa, mole e com marca de dedo.
  chiclete: { coast: 'cloud', land: ['pink', 'blush', 'red2', 'pink'], print: print([17, 11], 8, '.11.', '1221', '1221', '.11.'), marks: ['blush', 'margin'], trail: 'red2', sea: ['sky2', 'sky', 'white', 'sky2'], table: ['sky', 'white', 'pink', 'red2'], frame: ['red2', 'pink'], decor: [PIECES_3.wad, DECOR.candy, DECOR.goo, DECOR.candy] },
  // Rua sem ninguém. Quase.
  sombra: { coast: 'shard', land: ['night3', 'lilac', 'night1', 'lilac2'], print: print([25, 14], 12, '11111111', '.111111.', '...11...'), marks: ['night2', 'night2'], trail: 'glow', sea: ['night0', 'night1', 'lilac2', 'night2'], table: ['night3', 'night1', 'night4', 'night2'], frame: ['lilac2', 'lilac'], decor: [PIECES_3.lamp, DECOR.lamppost, DECOR.eyes, DECOR.lamppost] },
  // Tábua de passar, com uma marca que não sai.
  ferro: { coast: 'card', land: ['rule', 'silver2', 'red2', 'white'], print: print([12, 12], 0, '1...2.......', '1...2.......', '1...2.......', '111111111111', '1...2.......', '1...2.......', '1...2.......', '222222222222', '1...2.......'), marks: ['sky', 'margin'], trail: 'red2', sea: ['silver2', 'silver', 'white', 'silver'], table: ['margin', 'blush', 'sky2', 'red2'], frame: ['red2', 'red'], decor: [PIECES_3.press, DECOR.shirt, DECOR.puff, DECOR.shirt] },
};

/** Moldura do tabuleiro na luta: a sombra e a luz da madeira, na cor do lugar. */
export const frameOf = (enemy: EnemyId): CSSProperties => {
  const [dark, light] = PLACES[enemy].frame;
  return { '--frame-a': `var(--px-${dark})`, '--frame-b': `var(--px-${light})` } as CSSProperties;
};

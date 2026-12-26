/** Enfeites da borda de cada skin (SPEC-025 §2.4), um pixel por letra. */

import type { PixelArt } from '../pixel/pixel-image';

const WOOD = { b: 'brown', k: 'brown3', w: 'wood2', g: 'green', G: 'green2' } as const;

export const BRANCH: PixelArt = {
  rows: [
    '.....bb.................',
    '......bb................',
    '.......bb...............',
    '..kwb...bb..............',
    '...kkwbb.bb......b......',
    '.....kkwwbbb....bb......',
    '.......kkkwbbb.bb.......',
    '..........kkwbbbb.......',
    '......bb....kkwwbbb.....',
    '.....bb.......kkkwwbb...',
    '.....b...........kkkbb..',
    '....................kk..',
  ],
  colors: WOOD,
};

export const LEAF: PixelArt = { rows: ['..gg..', '.gggG.', 'gggGgg', 'ggGggG', '.GgGG.', '..k...'], colors: WOOD };

export const RING: PixelArt = {
  rows: ['.sss.', 's...S', 's...S', 's...S', 's.kkS', '..kk.'],
  colors: { s: 'silver', S: 'silver2', k: 'night4' },
};

export const PENCIL: PixelArt = {
  rows: [
    '.....wyyyyyyyyyyyyyyyyyyyyyssppp.',
    '...wwwyyyyyyyyyyyyyyyyyyyyyssppPP',
    'kkwwwwYYYYYYYYYYYYYYYYYYYYYSSpPPP',
    '...wwwYYYYYYYYYYYYYYYYYYYYYSSPPPP',
    '.....wOOOOOOOOOOOOOOOOOOOOOSSPPP.',
  ],
  colors: { k: 'ink', w: 'skin', y: 'glow', Y: 'gold', O: 'gold2', s: 'silver', S: 'silver2', p: 'pink', P: 'red' },
};

export const TAPE: PixelArt = {
  rows: ['.yyyyyyyyyyyyyyyyy.', 'yyyyyyyyyyyyyyyyyyy', '.yyyyYyyyyyyyYyyyy.', 'yyyyyyyyyyyyyyyyyyy', '.yyyyyyyyyyyyyyyyy.', 'YYYYYYYYYYYYYYYYYYY'],
  colors: { y: 'glow', Y: 'paper2' },
};

const LAMP = ['.kkkkkkk.', 'kLLLLLLLk', 'kLkkkkkLk', 'kLkwggkLk', 'kLkgggkLk', 'kLkggokLk', 'kLkkkkkLk', 'kLLLLLLLk', '.kkkkkkk.'];
export const LAMP_ON: PixelArt = { rows: LAMP, colors: { k: 'night0', L: 'lilac', w: 'white', g: 'glow', o: 'gold' } };
export const LAMP_OFF: PixelArt = { rows: LAMP, colors: { k: 'night0', L: 'lilac2', w: 'pink', g: 'red2', o: 'red2' } };

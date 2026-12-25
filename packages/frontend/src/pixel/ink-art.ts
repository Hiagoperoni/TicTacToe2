/**
 * A tinta do jogo nas escolhas (SPEC-025 §2.2): o escolhido leva uma mancha, ou uma borda pincelada
 * quando há desenho dentro, e um visto carimbado no canto, como na prova corrigida.
 */

import { pixelImage, type PixelArt } from './pixel-image';

const SIZE = 24;
/** Quanto a tinta falha em cada ponto da borda: irregular, mas igual dos dois lados do corte em 9. */
const RAGGED = [3, 2, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 2, 3];
const DRIPS = [10, 11];

/** `ring`: espessura da borda, com papel branco dentro; sem ela, a mancha é cheia. */
export function inkBlot(ring?: number): PixelArt {
  const at = (x: number, y: number): string => {
    const [left, right, top, bottom] = [x - RAGGED[y]!, SIZE - 1 - x - RAGGED[SIZE - 1 - y]!, y - RAGGED[x]!, SIZE - 1 - y - (DRIPS.includes(x) ? 0 : 1 + RAGGED[SIZE - 1 - x]!)];
    const depth = Math.min(left, right, top, bottom);
    const corner = Math.min(x, SIZE - 1 - x) + Math.min(y, SIZE - 1 - y);
    if (depth < 0 || corner < 3) return '.';
    if (ring !== undefined && depth >= ring) return 'w';
    // O brilho violeta da tinta fresca, o mesmo do X do logo.
    if (top === 1 && left > 2 && right > 2) return x % 7 === 3 ? 'L' : 'v';
    return 'k';
  };
  return { rows: Array.from({ length: SIZE }, (_, y) => Array.from({ length: SIZE }, (_, x) => at(x, y)).join('')), colors: { k: 'ink', w: 'white', v: 'lilac2', L: 'lilac' } };
}

/** Quadradinho da prova com o visto da professora: X, num jogo de X, parecia peça ou "fechar". */
export const BALLOT: PixelArt = {
  rows: [
    '.kkkkkkkkk.',
    'keeeeeeeeek',
    'keeeeeeewek',
    'keeeeeewwek',
    'keweeewweek',
    'kewweewweek',
    'keewwwweeek',
    'keeewwweeek',
    'keeeeweeeek',
    'kgggggggggk',
    '.kkkkkkkkk.',
  ],
  colors: { k: 'ink', w: 'white', e: 'green', g: 'green2' },
};

/** Variáveis do documento usadas por `styles/ink.css`. */
export const inkVars = (): Readonly<Record<string, string>> => ({
  '--ink-fill': pixelImage(inkBlot()),
  '--ink-ring': pixelImage(inkBlot(2)),
  '--ink-mark': pixelImage(BALLOT),
});

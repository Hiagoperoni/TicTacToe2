/** Cartaz da campanha (SPEC-022 §2.9): o tinteiro virou sobre a folha e a tinta espirra em X e O. */

import type { Color } from './palette';
import { Surface } from './surface';

/** Ruído fixo de 0 a 1: o mesmo tamanho de botão dá sempre o mesmo borrão. */
const noise = (n: number): number => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Borda ondulada sem emenda, em volta do centro. */
const wave = (angle: number): number => Math.sin(angle * 5 + 1) * 0.35 + Math.sin(angle * 9 + 4) * 0.4 + Math.sin(angle * 14) * 0.25;

function cross(s: Surface, x: number, y: number, size: number, color: Color): void {
  for (let i = 0; i < size; i++) {
    s.rect(x + i, y + i, 2, 1, color);
    s.rect(x + size - 1 - i, y + i, 2, 1, color);
  }
}

function ring(s: Surface, x: number, y: number, size: number, color: Color): void {
  s.rect(x + 1, y, size - 2, 2, color);
  s.rect(x + 1, y + size - 2, size - 2, 2, color);
  s.rect(x, y + 1, 2, size - 2, color);
  s.rect(x + size - 2, y + 1, 2, size - 2, color);
}

/** `side`: largura de cada retrato; o borrão cobre o que sobra, para o texto ficar sempre sobre a tinta. */
export function drawPoster(width: number, height: number, side: number): Surface {
  const s = new Surface(width, height);
  s.rect(0, 0, width, height, 'gold');
  // Pauta e o "#" do jogo, impressos na folha.
  for (let y = 6; y < height; y += 7) s.rect(0, y, width, 1, 'gold2');
  s.dither(0, 0, width, height, 'gold', 9);

  const [cx, cy] = [width / 2, height / 2];
  const [rx, ry] = [cx - side + 2, cy - 1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [dx, dy] = [(x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry];
      // Quase um retângulo: sobra pouco canto e o texto cabe inteiro.
      const far = (dx ** 8 + dy ** 8) ** (1 / 8);
      const edge = 0.95 + 0.05 * wave(Math.atan2(dy, dx));
      if (far < edge) s.dot(x, y, far > edge - 0.035 ? 'ink' : dy < -0.72 && far < edge - 0.1 && noise(x >> 2) > 0.6 ? 'night3' : 'night1');
    }
  }

  // Respingos: saem do borrão e viram peças.
  const marks: readonly (readonly [number, number, number])[] = [[0.06, 0.06, 7], [0.9, 0.06, 7]];
  marks.forEach(([fx, fy, size], i) => (i % 2 === 0 ? cross : ring)(s, Math.round(fx * (width - size)), Math.round(fy * (height - size)), size, i % 2 === 0 ? 'navy' : 'red2'));
  for (let i = 0; i < 14; i++) {
    const right = i % 2 === 1;
    const out = 2 + noise(i) * side * 0.7;
    const size = noise(i + 40) > 0.7 ? 2 : 1;
    s.rect(Math.round(right ? width - side + out : side - out), Math.round(noise(i + 20) * (height - 2)), size, size, 'night1');
  }
  return s;
}

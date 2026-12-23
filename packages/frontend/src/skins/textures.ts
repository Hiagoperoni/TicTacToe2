/** Superfícies das skins (SPEC-025 §2.4), desenhadas em pixels do jogo com a paleta do cenário. */

import type { SkinId } from '@ttt/shared/contracts';
import { Surface } from '../pixel/surface';

/** Maior que o tabuleiro no PC e no celular: a imagem nunca se repete dentro dele. */
export const TEXTURE = 232;
const PLANK = 29;

/** Ruído fixo: o mesmo desenho em todo aparelho. */
const noise = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function knot(s: Surface, cx: number, cy: number, rx: number): void {
  for (let y = -rx; y <= rx; y++) {
    for (let x = -rx * 2; x <= rx * 2; x++) {
      const d = Math.hypot(x / 1.5, y) / rx;
      if (d <= 1) s.dot(cx + x, cy + y, d <= 0.35 ? 'brown' : d <= 0.62 ? 'wood2' : d <= 0.82 ? 'wood' : 'wood2');
    }
  }
}

export function woodTexture(): Surface {
  const s = new Surface(TEXTURE, TEXTURE);
  s.rect(0, 0, TEXTURE, TEXTURE, 'wood');
  for (let p = 0; p * PLANK < TEXTURE; p++) {
    const top = p * PLANK;
    if (p % 3 === 1) s.dither(0, top, TEXTURE, PLANK, 'skin', 5);
    if (p % 3 === 2) s.dither(0, top, TEXTURE, PLANK, 'wood2', 2);
    for (let line = 4; line < PLANK - 2; line += 4) {
      const [start, bend] = [noise(p, line) * 60, 1 + noise(line, p) * 1.6];
      for (let x = 0; x < TEXTURE; x++) {
        if (noise(Math.floor(x / 9), top + line) < 0.42) continue;
        s.dot(x, top + line + Math.round(Math.sin((x + start) / 23) * bend), 'wood2');
      }
    }
    s.rect(0, top, TEXTURE, 1, 'skin');
    s.rect(0, top + PLANK - 1, TEXTURE, 1, 'brown');
  }
  knot(s, 176, 43, 6);
  knot(s, 38, 132, 5);
  knot(s, 128, 188, 4);
  return s;
}

export function paperTexture(): Surface {
  const s = new Surface(TEXTURE, TEXTURE);
  s.rect(0, 0, TEXTURE, TEXTURE, 'white');
  for (let y = 10; y < TEXTURE; y += 9) s.rect(0, y, TEXTURE, 1, 'rule');
  for (let i = 0; i < 260; i++) s.dot(Math.floor(noise(i, 1) * TEXTURE), Math.floor(noise(i, 2) * TEXTURE), 'paper');
  s.rect(4, 0, 1, TEXTURE, 'margin');
  return s;
}

export function arcadeTexture(): Surface {
  const s = new Surface(TEXTURE, TEXTURE);
  s.rect(0, 0, TEXTURE, TEXTURE, 'night1');
  for (let y = 0; y < TEXTURE; y++) s.dither(0, y, TEXTURE, 1, 'navy2', Math.round(9 * (1 - y / TEXTURE)));
  for (let y = 4; y < TEXTURE; y += 8) for (let x = 4; x < TEXTURE; x += 8) s.dot(x, y, 'navy');
  for (let i = 0; i < 70; i++) s.dot(Math.floor(noise(i, 5) * TEXTURE), Math.floor(noise(i, 9) * TEXTURE), i % 3 === 0 ? 'sky2' : 'lilac');
  return s;
}

const DRAW: Readonly<Partial<Record<SkinId, () => Surface>>> = { wood: woodTexture, paper: paperTexture, pixel: arcadeTexture };
let ready: Readonly<Record<string, string>> | null = null;

/** `--tex-<skin>` do documento; sem canvas (testes), a cor de baixo aparece no lugar. */
export function textureVars(): Readonly<Record<string, string>> {
  if (ready !== null) return ready;
  const canvas = document.createElement('canvas');
  if (canvas.getContext('2d') === null) return (ready = {});
  return (ready = Object.fromEntries(
    Object.entries(DRAW).map(([skin, draw]) => {
      draw().paint(canvas);
      return [`--tex-${skin}`, `url("${canvas.toDataURL()}")`];
    }),
  ));
}

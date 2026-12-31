/**
 * Peças por skin (SPEC-012 A2 · SPEC-025 §2.4), em viewBox 0..32. A luz vem do canto superior
 * esquerdo (ADR-014 §4). Fora da Clássica vetorial, toda peça é feita de pixels quadrados.
 */

import type { CSSProperties, ReactNode } from 'react';
import type { SkinId } from '@ttt/shared/contracts';
import { GRID, SEGMENTS, pencilStroke, woodRows, type Dot } from './mark-pixels';

export type ShapeId = 'X' | 'O' | 'D';

const LIGHT = 'rgb(255 255 255 / 0.4)';
/** Lado de baixo da peça: a cor dela mais funda, puxada para o frio (nunca preto por cima). */
const DARK = 'color-mix(in srgb, currentColor 52%, rgb(var(--sh, 84 20 104)))';

/* ——— Traço vetorial limpo, para prévias fora de um tabuleiro ——— */

function classic(id: ShapeId): ReactNode {
  if (id === 'X')
    return (
      <>
        <path pathLength={1} d="M7.5 7.5 L24.5 24.5" />
        <path pathLength={1} d="M24.5 7.5 L7.5 24.5" data-stroke="2" />
      </>
    );
  if (id === 'O') return <path pathLength={1} d="M16 5.5 A 10.5 10.5 0 1 1 15.99 5.5 Z" />;
  return <path pathLength={1} d="M8 16 L24 16" />;
}

/** Quadrados de uma malha `size`×`size`; cada um invade o vizinho para não abrir fresta na tela. */
function squares(dots: readonly Dot[], size: number): string {
  const px = 32 / size;
  const side = (px + 0.35).toFixed(2);
  return dots.map(([x, y]) => `M${(x * px).toFixed(2)} ${(y * px).toFixed(2)}h${side}v${side}h-${side}z`).join('');
}

/* ——— Madeira: peça torneada, com chanfro e veio ——— */

function wood(id: ShapeId): ReactNode {
  const { all, light, dark } = woodRows(id);
  return (
    <g shapeRendering="crispEdges">
      <path d={squares(all, GRID.wood)} fill="currentColor" />
      <path d={squares(dark, GRID.wood)} fill={DARK} />
      <path d={squares(light, GRID.wood)} fill={LIGHT} />
    </g>
  );
}

/* ——— Pixel Art: sprite 8×8 com brilho e sombra dentro da própria peça ——— */

const SPRITES: Record<ShapeId, readonly string[]> = {
  X: ['XX....XX', 'XXX..XXX', '.XXXXXX.', '..XXXX..', '..XXXX..', '.XXXXXX.', 'XXX..XXX', 'XX....XX'],
  O: ['..XXXX..', '.XXXXXX.', 'XXX..XXX', 'XX....XX', 'XX....XX', 'XXX..XXX', '.XXXXXX.', '..XXXX..'],
  D: ['........', '........', '........', 'XXXXXXXX', 'XXXXXXXX', '........', '........', '........'],
};
const HIGHLIGHTS: Record<ShapeId, readonly Dot[]> = {
  X: [[0, 0], [1, 1], [6, 0]],
  O: [[2, 0], [1, 1], [0, 2]],
  D: [[0, 3], [1, 3]],
};
/** Sombra embaixo e à direita: sempre sobre pixel aceso, senão suja o buraco do O. */
export const SHADES: Record<ShapeId, readonly Dot[]> = {
  X: [[7, 7], [6, 7], [0, 7], [1, 7], [7, 6], [4, 4], [5, 5]],
  O: [[2, 7], [3, 7], [4, 7], [5, 7], [6, 6], [7, 5], [7, 4]],
  D: [[2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4]],
};
const PX = 3.25;
const ORIGIN = 1.4;
/** Cada pixel invade 0,4 do vizinho: com crispEdges, menos que ~1px de tela arredonda e abre fresta. */
const SIDE = PX + 0.4;

export const isLit = (id: ShapeId, [x, y]: Dot): boolean => SPRITES[id][y]?.[x] === 'X';

/** Path de pixels quadrados (exportado para teste). */
export function spritePath(rows: readonly string[]): string {
  const parts: string[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] !== 'X') continue;
      parts.push(`M${(ORIGIN + x * PX).toFixed(2)} ${(ORIGIN + y * PX).toFixed(2)}h${SIDE}v${SIDE}h-${SIDE}z`);
    }
  });
  return parts.join('');
}

function pixel(id: ShapeId): ReactNode {
  const at = (dots: readonly Dot[]) => dots.map(([x, y]) => `M${ORIGIN + x * PX} ${ORIGIN + y * PX}h${PX}v${PX}h-${PX}z`).join('');
  return (
    <g shapeRendering="crispEdges">
      <path d={spritePath(SPRITES[id])} fill="currentColor" />
      <path d={at(SHADES[id])} fill={DARK} className="ttt-mark__px-shadow" />
      <path d={at(HIGHLIGHTS[id])} fill="rgb(255 255 255 / 0.5)" />
    </g>
  );
}

/* ——— Papel e Lápis: o risco é feito aos pedaços, como a mão ——— */

/** Variação determinística da peça desenhada (exportado para teste). */
export function paperVariant(seed: number): number {
  return ((seed % 3) + 3) % 3;
}

function paper(id: ShapeId, seed: number): ReactNode {
  return pencilStroke(id, paperVariant(seed)).flatMap((line, n) =>
    line.map(({ core, grain }, i) => (
      <g key={`${n}-${i}`} className="ttt-mark__seg" style={{ '--i': n * (SEGMENTS + 1) + i } as CSSProperties} shapeRendering="crispEdges">
        <path d={squares(core, GRID.paper)} fill="currentColor" data-stroke={n + 1} />
        <path d={squares(grain, GRID.paper)} fill="currentColor" data-stroke={n + 1} className="ttt-mark__sketch" />
      </g>
    )),
  );
}

export function shapeFor(skin: SkinId, id: ShapeId, seed: number): ReactNode {
  switch (skin) {
    case 'wood':
      return wood(id);
    case 'pixel':
      return pixel(id);
    case 'paper':
      return paper(id, seed);
    default:
      return classic(id);
  }
}

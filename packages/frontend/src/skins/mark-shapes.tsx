/**
 * Geometria das peças por skin (SPEC-012 A2), tudo em viewBox 0..32.
 * Luz fixa no canto superior esquerdo (ADR-014 §4): realces em cima/esquerda,
 * sombras embaixo/direita.
 */

import type { ReactNode } from 'react';
import type { SkinId } from '@ttt/shared/contracts';

export type ShapeId = 'X' | 'O' | 'D';

const LIGHT = 'rgb(255 255 255 / 0.42)';
const DARK = 'rgb(0 0 0 / 0.22)';
const GRAIN = 'rgb(0 0 0 / 0.14)';

/* ——— Clássica: traço vetorial limpo ——— */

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

/* ——— Madeira: peça torneada com chanfro e veio ——— */

function woodBar(rotate: number, key: string): ReactNode {
  return (
    <g key={key} transform={`rotate(${rotate} 16 16)`}>
      <rect x="3.5" y="12.6" width="25" height="6.8" rx="3.4" fill="currentColor" />
      <path d="M6.5 16.2 H25.5" stroke={GRAIN} strokeWidth="0.55" fill="none" />
      <path d="M8 17.8 H23" stroke={GRAIN} strokeWidth="0.45" fill="none" />
      <rect x="5.5" y="13.3" width="21" height="1.5" rx="0.75" fill={LIGHT} />
      <rect x="6" y="17.9" width="20" height="1" rx="0.5" fill={DARK} />
    </g>
  );
}

function wood(id: ShapeId): ReactNode {
  if (id === 'X') return [woodBar(45, 'a'), woodBar(-45, 'b')];
  if (id === 'O')
    return (
      <>
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M16 4.8 A11.2 11.2 0 1 1 15.99 4.8 Z M16 10.4 A5.6 5.6 0 1 0 16.01 10.4 Z"
        />
        <circle cx="16" cy="16" r="8.4" fill="none" stroke={GRAIN} strokeWidth="0.55" />
        <circle cx="16" cy="16" r="6.6" fill="none" stroke={GRAIN} strokeWidth="0.4" />
        <path d="M7.2 13 A9.6 9.6 0 0 1 14 6.6" fill="none" stroke={LIGHT} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M24.8 19 A9.6 9.6 0 0 1 18 25.4" fill="none" stroke={DARK} strokeWidth="1.3" strokeLinecap="round" />
        <path d="M20.4 18.6 A5.6 5.6 0 0 1 17 21.4" fill="none" stroke={LIGHT} strokeWidth="0.9" strokeLinecap="round" />
      </>
    );
  return (
    <>
      <rect x="6" y="12.8" width="20" height="6.4" rx="3.2" fill="currentColor" />
      <rect x="8" y="13.5" width="16" height="1.4" rx="0.7" fill={LIGHT} />
    </>
  );
}

/* ——— Pixel Art: sprite 8×8 com sombra dura de 1 pixel ——— */

const SPRITES: Record<ShapeId, readonly string[]> = {
  X: ['XX....XX', 'XXX..XXX', '.XXXXXX.', '..XXXX..', '..XXXX..', '.XXXXXX.', 'XXX..XXX', 'XX....XX'],
  O: ['..XXXX..', '.XXXXXX.', 'XXX..XXX', 'XX....XX', 'XX....XX', 'XXX..XXX', '.XXXXXX.', '..XXXX..'],
  D: ['........', '........', '........', 'XXXXXXXX', 'XXXXXXXX', '........', '........', '........'],
};
const HIGHLIGHTS: Record<ShapeId, readonly (readonly [number, number])[]> = {
  X: [[0, 0], [1, 1], [6, 0]],
  O: [[2, 0], [1, 1], [0, 2]],
  D: [[0, 3], [1, 3]],
};
const PX = 3.25;
const ORIGIN = 1.4;
/** Cada pixel invade 0,4 do vizinho: com crispEdges, menos que ~1px de tela arredonda e abre fresta. */
const SIDE = PX + 0.4;

/** Path de pixels quadrados (exportado para teste). */
export function spritePath(rows: readonly string[], dx = 0, dy = 0): string {
  const parts: string[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] !== 'X') continue;
      parts.push(`M${(ORIGIN + x * PX + dx).toFixed(2)} ${(ORIGIN + y * PX + dy).toFixed(2)}h${SIDE}v${SIDE}h-${SIDE}z`);
    }
  });
  return parts.join('');
}

function pixel(id: ShapeId): ReactNode {
  const rows = SPRITES[id];
  const hi = HIGHLIGHTS[id].map(([x, y]) => `M${ORIGIN + x * PX} ${ORIGIN + y * PX}h${PX}v${PX}h-${PX}z`).join('');
  return (
    <g shapeRendering="crispEdges">
      <path d={spritePath(rows, PX, PX)} fill="rgb(0 0 0 / 0.38)" className="ttt-mark__px-shadow" />
      <path d={spritePath(rows)} fill="currentColor" />
      <path d={hi} fill="rgb(255 255 255 / 0.5)" />
    </g>
  );
}

/* ——— Papel e Lápis: traço à mão, 3 variações determinísticas ——— */

const PAPER_X: readonly (readonly [string, string])[] = [
  ['M8 7.5 Q15 15.5 24.8 25', 'M24 7 Q17 16.5 7.2 24.6'],
  ['M7.2 8.4 Q16.5 14.8 24 24.2', 'M25 8.2 Q15.4 15.2 8.4 25.4'],
  ['M8.6 6.8 Q14.5 16.6 23.6 25.6', 'M23.2 7.8 Q16.2 17.4 7.6 23.8'],
];
const PAPER_O: readonly string[] = [
  'M17.5 6.2 C10 5.2 5.6 10.8 6.2 16.8 C6.8 23 11.6 26.4 17 25.8 C22.8 25.2 26.4 20.4 25.8 14.6 C25.3 9.6 21.4 6.4 15.2 7.4',
  'M15 5.8 C9 6.4 5.8 11.6 6.6 17.4 C7.4 23.4 12.6 26.2 17.8 25.4 C23.4 24.4 26.2 19.2 25.4 13.8 C24.6 8.8 20.2 5.6 13.6 7.2',
  'M18.2 7 C11.6 5.4 6.4 9.6 6.4 15.8 C6.4 22.4 11 26 16.4 26 C22.4 26 25.8 21.6 25.6 15.6 C25.4 10.2 21.8 6.6 15.4 6.6',
];
const PAPER_D: readonly string[] = ['M7.5 16.6 Q16 14.6 24.5 15.8', 'M7 15.4 Q15 17.2 25 15.9', 'M8 16 Q17 15 24 16.8'];

/** Variação determinística da peça desenhada (exportado para teste). */
export function paperVariant(seed: number): number {
  return ((seed % 3) + 3) % 3;
}

function stroke(d: string, key: string, second = false): ReactNode {
  return (
    <g key={key}>
      <path pathLength={1} d={d} data-stroke={second ? '2' : '1'} />
      <path pathLength={1} d={d} data-stroke={second ? '2' : '1'} className="ttt-mark__sketch" />
    </g>
  );
}

function paper(id: ShapeId, seed: number): ReactNode {
  const v = paperVariant(seed);
  if (id === 'X') return [stroke(PAPER_X[v][0], 'a'), stroke(PAPER_X[v][1], 'b', true)];
  if (id === 'O') return stroke(PAPER_O[v], 'o');
  return stroke(PAPER_D[v], 'd');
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

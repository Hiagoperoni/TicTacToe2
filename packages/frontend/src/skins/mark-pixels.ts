/** Pontos das peças de Madeira e de Papel (SPEC-025 §2.4): só conta, sem React. */

import type { ShapeId } from './mark-shapes';

export type Dot = readonly [number, number];
export const GRID = { wood: 12, paper: 15 } as const;
/** Pedaços de cada risco do lápis. */
export const SEGMENTS = 6;

const INSIDE: Readonly<Record<ShapeId, (x: number, y: number) => boolean>> = {
  X: (x, y) => Math.abs(x - y) <= 1 || Math.abs(x + y - 11) <= 1,
  O: (x, y) => {
    const r = Math.hypot(x - 5.5, y - 5.5);
    return r <= 6 && r >= 2.6;
  },
  D: (x, y) => y >= 4 && y <= 7 && x >= 1 && x <= 10,
};

export interface WoodPiece {
  readonly all: readonly Dot[];
  readonly light: readonly Dot[];
  readonly dark: readonly Dot[];
}

const cells = (size: number): readonly Dot[] => Array.from({ length: size * size }, (_, i) => [i % size, Math.floor(i / size)] as const);

/** Chanfro: claro onde a luz bate, escuro do lado oposto, e o veio no miolo. */
function carve(id: ShapeId): WoodPiece {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < 12 && y < 12 && INSIDE[id](x, y);
  const all = cells(12).filter(([x, y]) => on(x, y));
  const lit = ([x, y]: Dot) => !on(x, y - 1) && on(x, y + 1);
  const shaded = ([x, y]: Dot) => !on(x, y + 1) || (!on(x + 1, y) && on(x - 1, y) && on(x, y - 1));
  return { all, light: all.filter(lit), dark: all.filter((dot) => !lit(dot) && (shaded(dot) || (dot[0] * 5 + dot[1] * 3) % 13 === 0)) };
}

const WOOD: Readonly<Record<ShapeId, WoodPiece>> = { X: carve('X'), O: carve('O'), D: carve('D') };
export const woodRows = (id: ShapeId): WoodPiece => WOOD[id];

/** Riscos à mão: três jeitos de cada um. Curvas em viewBox 0..32, como `M` seguido de `Q` ou `C`. */
const LINES: Readonly<Record<ShapeId, readonly (readonly string[])[]>> = {
  X: [
    ['M6 5.5 Q15 15.5 26 27', 'M26 5 Q17 16.5 5 26.6'],
    ['M5.2 6.4 Q16.5 14.8 26 26.2', 'M27 6.2 Q15.4 15.2 6.4 27.4'],
    ['M6.6 4.8 Q14.5 16.6 25.6 27.6', 'M25.2 5.8 Q16.2 17.4 5.6 25.8'],
  ],
  O: [
    ['M17.5 4.2 C10 3.2 3.6 10.8 4.2 16.8 C4.8 24 11.6 28.4 17 27.8 C23.8 27.2 28.4 20.4 27.8 14.6 C27.3 8.6 21.4 4.4 14.2 5.4'],
    ['M15 3.8 C8 4.4 3.8 11.6 4.6 17.4 C5.4 24.4 12.6 28.2 17.8 27.4 C24.4 26.4 28.2 19.2 27.4 13.8 C26.6 7.8 20.2 3.6 12.6 5.2'],
    ['M18.2 5 C10.6 3.4 4.4 8.6 4.4 15.8 C4.4 23.4 11 28 16.4 28 C23.4 28 27.8 21.6 27.6 15.6 C27.4 9.2 21.8 4.6 14.4 4.6'],
  ],
  D: [['M6 16.6 Q16 14.6 26 15.8'], ['M5.5 15.4 Q15 17.2 26.5 15.9'], ['M6.5 16 Q17 15 25.5 16.8']],
};

/** Percorre a curva em passos curtos. */
function walk(path: string): readonly Dot[] {
  const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  const cubic = path.includes('C');
  const points: Dot[] = [];
  let [x0, y0] = [numbers[0]!, numbers[1]!];
  for (let i = 2; i < numbers.length; i += cubic ? 6 : 4) {
    const [ax, ay, bx, by, cx = 0, cy = 0] = numbers.slice(i, i + (cubic ? 6 : 4)) as [number, number, number, number, number?, number?];
    for (let n = 0; n <= 24; n++) {
      const [t, s] = [n / 24, 1 - n / 24];
      points.push(cubic ? [s ** 3 * x0 + 3 * s * s * t * ax + 3 * s * t * t * bx + t ** 3 * cx, s ** 3 * y0 + 3 * s * s * t * ay + 3 * s * t * t * by + t ** 3 * cy] : [s * s * x0 + 2 * s * t * ax + t * t * bx, s * s * y0 + 2 * s * t * ay + t * t * by]);
    }
    [x0, y0] = cubic ? [cx, cy] : [bx, by];
  }
  return points;
}

export interface Segment {
  readonly core: readonly Dot[];
  /** Grafite falhado ao lado do risco. */
  readonly grain: readonly Dot[];
}

function draw(path: string): readonly Segment[] {
  const size = GRID.paper;
  const taken = new Set<number>();
  const take = (x: number, y: number): boolean => {
    const key = y * size + x;
    if (x < 0 || y < 0 || x >= size || y >= size || taken.has(key)) return false;
    taken.add(key);
    return true;
  };
  const trail = walk(path).map(([x, y]) => [Math.round((x / 32) * size - 0.5), Math.round((y / 32) * size - 0.5)] as const).filter(([x, y]) => take(x, y));
  const length = Math.ceil(trail.length / SEGMENTS);
  return Array.from({ length: SEGMENTS }, (_, i) => {
    const core = trail.slice(i * length, (i + 1) * length);
    const beside = core.map(([x, y]) => [x + 1, y] as const).filter(([x, y]) => take(x, y));
    const solid = beside.filter(([x, y]) => (x * 3 + y * 7) % 5 !== 0);
    return { core: [...core, ...solid], grain: beside.filter((dot) => !solid.includes(dot)) };
  });
}

const DRAWN = new Map<string, readonly (readonly Segment[])[]>();
export function pencilStroke(id: ShapeId, variant: number): readonly (readonly Segment[])[] {
  const key = `${id}${variant}`;
  if (!DRAWN.has(key)) DRAWN.set(key, LINES[id][variant]!.map(draw));
  return DRAWN.get(key)!;
}

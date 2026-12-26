/** Desenhos prontos para o canvas (SPEC-030 §2.3): cor chapada, volume (luz de cima à esquerda) e silhueta. */

type Rows = readonly string[];
export interface Raster {
  readonly size: number;
  /** Com luz na borda de cima e sombra na de baixo. */
  readonly lit: HTMLCanvasElement;
  readonly shape: HTMLCanvasElement;
}

const made = new WeakMap<Rows, Raster | null>();
const tokens = new Map<string, string>();

/** `var(--px-…)` só vale no CSS: o canvas precisa da cor pronta. */
export function colorOf(value: string | undefined, el: Element): string {
  const token = /--[\w-]+/.exec(value ?? '')?.[0];
  if (token === undefined) return value ?? '#2b2136';
  let found = tokens.get(token);
  if (found === undefined) tokens.set(token, (found = getComputedStyle(el).getPropertyValue(token).trim() || '#2b2136'));
  return found;
}

/** O que está fora do desenho, alcançado pelas beiradas. */
function outside(rows: Rows): (x: number, y: number) => boolean {
  const n = rows.length;
  const seen = new Set<number>();
  const queue: [number, number][] = [];
  const visit = (x: number, y: number): void => {
    if (x < 0 || y < 0 || x >= n || y >= n || seen.has(y * n + x) || (rows[y]![x] ?? '.') !== '.') return;
    seen.add(y * n + x);
    queue.push([x, y]);
  };
  for (let i = 0; i < n; i++) [visit(i, 0), visit(i, n - 1), visit(0, i), visit(n - 1, i)];
  for (let p = queue.pop(); p !== undefined; p = queue.pop()) [visit(p[0] + 1, p[1]), visit(p[0] - 1, p[1]), visit(p[0], p[1] + 1), visit(p[0], p[1] - 1)];
  return (x, y) => x < 0 || y < 0 || x >= n || y >= n || seen.has(y * n + x);
}

export function rasterOf(rows: Rows, palette: Readonly<Record<string, string>>, el: Element): Raster | null {
  const known = made.get(rows);
  if (known !== undefined) return known;
  const size = rows.length;
  const sheet = (): [HTMLCanvasElement, CanvasRenderingContext2D | null] => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return [canvas, canvas.getContext?.('2d') ?? null];
  };
  const [[lit, a], [shape, b]] = [sheet(), sheet()];
  if (a === null || b === null) {
    made.set(rows, null);
    return null;
  }
  const out = outside(rows);
  // Contorno: encosta no lado de fora. O volume mora logo depois dele.
  const rim = (x: number, y: number): boolean => out(x, y) || out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1);
  rows.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      const letter = row[x] ?? '.';
      if (letter === '.') continue;
      a.fillStyle = colorOf(palette[letter], el);
      a.fillRect(x, y, 1, 1);
      b.fillRect(x, y, 1, 1);
      if (letter === 'k' || rim(x, y)) continue;
      const [light, dark] = [rim(x, y - 1) || rim(x - 1, y), rim(x, y + 1) || rim(x + 1, y)];
      if (light === dark) continue;
      a.fillStyle = light ? 'rgb(255 255 255 / 0.24)' : 'rgb(43 33 84 / 0.26)';
      a.fillRect(x, y, 1, 1);
    }
  });
  const raster = { size, lit, shape };
  made.set(rows, raster);
  return raster;
}

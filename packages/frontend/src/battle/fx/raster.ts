/** Desenhos prontos para o canvas (SPEC-030 §2.3): volume (luz de cima à esquerda), sombra, reflexo e rastro. */

import { AGES, PLUM, accentOf, blend, castAt, css, echoAt, mirrorAt, shadeOf, type Ink, type Rgb, type Shade } from './shade';

type Rows = readonly string[];
export interface Raster {
  readonly size: number;
  /** Com luz na borda de cima e sombra na de baixo. */
  readonly lit: HTMLCanvasElement;
  readonly tones: Shade;
  /** O rastro, do mais novo ao que está sumindo. */
  readonly echoes: readonly HTMLCanvasElement[];
  /** Sombra deitada e reflexo (`shade.ts`). */
  readonly cast: HTMLCanvasElement;
  readonly mirror: HTMLCanvasElement;
  /** Silhueta para a sombra de quem está no ar. */
  readonly blot: HTMLCanvasElement;
  /** Onde o desenho encosta no chão: altura, meio e metade da largura, em lados do desenho. */
  readonly foot: number;
  readonly base: readonly [mid: number, half: number];
}

let made = new WeakMap<Rows, Raster | null>();
let tint = PLUM;
const tokens = new Map<string, string>();

/** `var(--px-…)` só vale no CSS: o canvas precisa da cor pronta. */
export function colorOf(value: string | undefined, el: Element): string {
  const token = /--[\w-]+/.exec(value ?? '')?.[0];
  if (token === undefined) return value ?? '#2b2136';
  let found = tokens.get(token);
  if (found === undefined) tokens.set(token, (found = getComputedStyle(el).getPropertyValue(token).trim() || '#2b2136'));
  return found;
}

/** `#rgb`, `#rrggbb` ou `rgb(…)` em números. */
export function rgbOf(color: string): Rgb {
  if (!color.startsWith('#')) return (color.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [43, 33, 54]) as unknown as Rgb;
  const hex = color.length === 4 ? [...color.slice(1)].map((c) => c + c).join('') : color.slice(1);
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
}

/** A hora mudou a cor da sombra (`--sh`): os desenhos prontos são refeitos. */
export function dye(el: Element): void {
  const found = getComputedStyle(el).getPropertyValue('--sh').trim();
  if (found === '') return;
  const next = rgbOf(`rgb(${found})`);
  if (next.join() === tint.join()) return;
  tint = next;
  made = new WeakMap();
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
  const [lit, a] = sheet();
  if (a === null) {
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
      if (letter === 'k' || rim(x, y)) continue;
      const [light, dark] = [rim(x, y - 1) || rim(x - 1, y), rim(x, y + 1) || rim(x + 1, y)];
      if (light === dark) continue;
      a.fillStyle = light ? 'rgb(255 255 255 / 0.24)' : 'rgb(43 33 84 / 0.26)';
      a.fillRect(x, y, 1, 1);
    }
  });
  const inks: { x: number; y: number; own: Rgb; edge: boolean }[] = [];
  rows.forEach((row, y) => Array.from(row).forEach((letter, x) => {
    if (letter !== '.') inks.push({ x, y, own: rgbOf(colorOf(palette[letter], el)), edge: letter === 'k' });
  }));
  // O contorno é de todo mundo: quem dá a cor é o miolo.
  const tones = shadeOf(accentOf(inks.filter((i) => !i.edge).map((i) => i.own)), tint);
  const foot = Math.max(...inks.map((i) => i.y), 0) + 1;
  // A pisada é a largura do terço de baixo: quem tem haste fina faz contato fino.
  const low = inks.filter((i) => i.y >= foot - size * 0.3).map((i) => i.x);
  const [left, right] = [Math.min(...low, size), Math.max(...low, 0) + 1];
  const draw = (color: (own: Rgb, x: number, y: number, h: number) => Ink): HTMLCanvasElement => {
    const [canvas, ctx] = sheet();
    for (const { x, y, own } of inks) {
      const found = color(own, x, y, (foot - y - 1) / foot);
      if (ctx === null) continue;
      ctx.fillStyle = css(found.color, found.alpha);
      ctx.fillRect(x, y, 1, 1);
    }
    return canvas;
  };
  const raster: Raster = {
    size,
    lit,
    tones,
    echoes: Array.from({ length: AGES }, (_, age) => draw((own, x, y) => echoAt(own, tones.accent, age, x, y))),
    cast: draw((_own, _x, _y, h) => castAt(tones, h)),
    mirror: draw((own, _x, _y, h) => mirrorAt(own, h)),
    blot: draw((_own, x, y) => ({ color: out(x, y + 1) || out(x + 1, y) ? tones.bounce : blend(tones.body, tones.core, 0.3), alpha: 1 })),
    foot: foot / size,
    base: [(left + right) / 2 / size - 0.5, Math.max(0.06, ((right - left) / size) * 0.46)],
  };
  made.set(rows, raster);
  return raster;
}

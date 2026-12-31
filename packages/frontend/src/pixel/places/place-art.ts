/** Como o lugar de um chefe vira desenho (SPEC-040 §2.1): contorno, estampa e onde cabem os enfeites. */

import type { Point } from '../map-art';
import { COLORS, SHADES, type Color } from '../palette';
import type { Surface } from '../surface';
import type { Decor } from './decor';
import type { Coast, Place } from './places';

/** Raio da costa no ângulo `a`; 1 é a elipse lisa. Nunca encolhe a ponto de deixar a trilha no mar. */
const COASTS: Readonly<Record<Coast, (a: number, shape: number) => number>> = {
  blob: (a, shape) => 1 + 0.07 * Math.sin(a * 3 + shape) + 0.05 * Math.sin(a * 7 + shape * 2),
  gear: (a) => (Math.sin(a * 12) > 0 ? 1.06 : 0.97),
  card: (a) => 0.92 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2,
  cloud: (a) => 0.94 + 0.13 * Math.abs(Math.sin(a * 4.5)),
  shard: (a, shape) => 0.95 + 0.14 * Math.abs((((a + Math.PI) * 5.5) / Math.PI + shape * 0.3) % 1 - 0.5) * 2,
};
export const coastAt = (coast: Coast, a: number, shape: number): number => COASTS[coast](a, shape);

const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** Cor da estampa no ponto, ou nada. */
export function printAt({ print: { tile, every, shift }, marks }: Pick<Place, 'print' | 'marks'>, x: number, y: number): Color | undefined {
  const row = Math.floor(y / every[1]);
  const mark = tile[mod(y, every[1])]?.[mod(x - row * shift, every[0])];
  return mark === '1' ? marks[0] : mark === '2' ? marks[1] : undefined;
}

export interface Put {
  readonly sprite: Decor;
  readonly x: number;
  readonly y: number;
}
const sizeOf = (sprite: Decor): number => sprite.poses.item.length;

/** Onde os enfeites podem ficar, em partes da folha: o primeiro lugar livre serve. */
const SPOTS: readonly (readonly [number, number])[] = [[0.3, 0.34], [0.86, 0.5], [0.5, 0.86], [0.46, 0.24], [0.27, 0.5], [0.84, 0.74], [0.3, 0.88], [0.62, 0.86], [0.16, 0.52], [0.86, 0.36], [0.5, 0.42]];

/** Enfeites da ilha, longe dos pontos e da trilha. Em tela pequena, menos enfeites. */
export function isleSpots({ decor }: Place, busy: readonly Point[], width: number, height: number): readonly Put[] {
  const route = [...busy].sort((a, b) => a.x - b.x);
  const taken: { x: number; y: number; r: number }[] = [
    ...busy.map((p) => ({ ...p, r: 15 })),
    // Dona Ana fica de pé acima do ponto em que está.
    ...busy.map((p) => ({ x: p.x, y: p.y - 14, r: 11 })),
    ...route.slice(1).flatMap((to, i) => [0.25, 0.5, 0.75].map((k) => ({ x: route[i]!.x + (to.x - route[i]!.x) * k, y: route[i]!.y + (to.y - route[i]!.y) * k, r: 3 }))),
  ];
  const out: Put[] = [];
  for (const sprite of decor) {
    const half = sizeOf(sprite) / 2;
    const spot = SPOTS.map(([x, y]) => ({ x: x * width, y: y * height })).find(({ x, y }) => y - half > 2 && y + half < height - 2 && taken.every((t) => Math.hypot(t.x - x, t.y - y) > t.r + half * 0.9));
    if (spot === undefined) continue;
    taken.push({ ...spot, r: half });
    out.push({ sprite, x: Math.round(spot.x - half), y: Math.round(spot.y - half) });
  }
  // De trás para a frente, para quem está perto cobrir quem está longe.
  return out.sort((a, b) => a.y + sizeOf(a.sprite) - b.y - sizeOf(b.sprite));
}

/** À noite, a mesma mesa um tom de sombra abaixo. */
const NIGHT = (color: Color): Color => COLORS[SHADES[1]![COLORS.indexOf(color)]!]!;
const lit = (light: 'day' | 'night') => (color: Color): Color => (light === 'day' ? color : NIGHT(color));
export function tableTones({ table }: Place, light: 'day' | 'night'): { readonly wall: Color; readonly seam: Color; readonly knot: Color; readonly desk: Color; readonly groove: Color } {
  const [wall, seam, desk, groove] = table.map(lit(light)) as unknown as Place['table'];
  return { wall, seam, knot: seam, desk, groove };
}

/** A toalha da mesa é o chão da ilha: mesma cor, mesma estampa, mesma barra. */
export function drawCloth(s: Surface, place: Place, from: number, light: 'day' | 'night'): void {
  const tone = lit(light);
  const [top, edge, side] = place.land.map(tone) as [Color, Color, Color];
  s.rect(0, from, s.width, s.height - from, top);
  for (let y = from + 8; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const mark = printAt(place, x, y - from);
      if (mark !== undefined) s.dot(x, y, tone(mark));
    }
  }
  s.rect(0, from, s.width, 4, edge);
  s.rect(0, from + 4, s.width, 1, side);
}

export interface Area {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
const hits = (a: Area, b: Area): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Enfeites em volta do tabuleiro, no dobro do tamanho, só onde não há nada: `busy` são as peças da tela. */
export function deskSpots({ decor }: Place, busy: readonly Area[], width: number, height: number, desk: number): readonly Put[] {
  const taken: Area[] = [...busy];
  const out: Put[] = [];
  for (const [i, sprite] of decor.entries()) {
    const size = sizeOf(sprite) * 2;
    const free: Area[] = [];
    for (let y = desk - Math.round(size * 0.3); y + size < height - 2; y += 6) {
      for (let x = 3; x + size < width - 3; x += 6) {
        const spot = { x, y, w: size, h: size };
        if (!taken.some((t) => hits(spot, t))) free.push(spot);
      }
    }
    // Um de cada lado, alternando, e sempre o mais perto do canto.
    const side = (spot: Area): number => (i % 2 === 0 ? spot.x : width - spot.x - size) + Math.abs(spot.y - height * (i < 2 ? 0.45 : 0.86)) * 0.8;
    const spot = free.sort((a, b) => side(a) - side(b))[0];
    if (spot === undefined) continue;
    taken.push({ x: spot.x - 6, y: spot.y - 6, w: size + 12, h: size + 12 });
    out.push({ sprite, x: spot.x, y: spot.y });
  }
  return out;
}

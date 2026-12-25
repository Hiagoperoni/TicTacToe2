/** O que se vê pela janela redonda: céu, sol ou lua no lugar certo, nuvem e estrelas (SPEC-030 §2.9). */

import type { Light } from './lights';
import type { Color } from './palette';
import { lowSun, type Sky } from './sky';
import { bayer, type Surface } from './surface';

const DISC = 6.5;
const STARS = [[9, -9], [12, 3], [-12, 6], [2, 11], [-8, -12], [-3, 4], [15, -3]] as const;
/** Faixas do céu, de cima para baixo. */
const BANDS: Readonly<Record<'day' | 'low' | 'night', readonly Color[]>> = {
  day: ['sky2', 'sky', 'sky', 'sky'],
  low: ['lilac', 'pink', 'blush', 'gold'],
  night: ['navy2', 'navy2', 'navy', 'navy'],
};

/** Centro do astro em relação ao da janela: nasce à esquerda, sobe em arco e some à direita. */
export const orbOf = ({ at }: Sky, r: number): readonly [number, number] => [
  Math.round(-Math.cos(Math.PI * at) * (r - 6)),
  Math.round(r * 0.62 - Math.sin(Math.PI * at) * r * 1.08),
];

/** Lado aceso da lua: cresce da direita para a esquerda e míngua do mesmo jeito. */
function moonlit(i: number, j: number, moon: number): boolean {
  const edge = Math.sqrt(Math.max(0, DISC * DISC - j * j));
  const cut = Math.cos(2 * Math.PI * moon) * edge;
  return moon <= 0.5 ? i >= cut : i <= -cut;
}

export function drawSky(s: Surface, cx: number, cy: number, r: number, light: Light, sky: Sky): void {
  const night = light === 'night';
  const bands = BANDS[night ? 'night' : lowSun(sky) ? 'low' : 'day'];
  const inside = (i: number, j: number) => Math.hypot(i, j) < r;
  const put = (i: number, j: number, color: Color) => inside(i, j) && s.dot(cx + i, cy + j, color);
  for (let j = -r; j <= r; j++) {
    const deep = ((j + r) / (r * 2)) * (bands.length - 1);
    for (let i = -r; i <= r; i++) put(i, j, bands[Math.floor(deep) + ((deep % 1) * 16 > bayer(cx + i, cy + j) ? 1 : 0)]!);
  }
  if (night) for (const [i, j] of STARS) put(i, j, 'white');
  const [x, y] = orbOf(sky, r);
  // O céu clareia em volta do astro, só dentro da moldura.
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (inside(i, j)) s.lift(cx + i, cy + j, night ? 'cool' : 'sun', 2.4 * (1 - Math.hypot(i - x, j - y) / (r * 0.9)));
  // Lua nova: um fiapo ainda aparece, para a janela nunca ficar vazia.
  const moon = Math.min(0.92, Math.max(0.08, sky.moon));
  for (let j = -7; j <= 7; j++) {
    for (let i = -7; i <= 7; i++) {
      if (Math.hypot(i, j) >= DISC) continue;
      if (!night) put(x + i, y + j, Math.hypot(i, j) > 5 && lowSun(sky) ? 'gold' : 'glow');
      else if (moonlit(i, j, moon)) put(x + i, y + j, (i === 1 && j === -2) || (i === -2 && j === 2) || (i === 3 && j === 3) ? 'silver2' : 'glow');
      else put(x + i, y + j, 'navy');
    }
  }
}

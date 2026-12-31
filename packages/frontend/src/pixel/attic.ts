/** O sótão de Dona Ana (SPEC-022 §2.3): parede, janela, estante, mesa e abajur. */

import { beamAt, beamOf, paneOf, type Beam, type Light } from './lights';
import type { Color, Tone } from './palette';
import { drawSky } from './heavens';
import { lowSun, NOON, slantOf, type Sky } from './sky';
import { deskSpots, drawCloth, tableTones, type Area } from './places/place-art';
import type { Place } from './places/places';
import { stamp } from './stamp';
import { Surface, type Lamp } from './surface';

export type { Light };

/** Sorteio fixo: o mesmo tamanho dá sempre o mesmo desenho. */
function sequence(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

interface Tones {
  readonly wall: Color;
  readonly seam: Color;
  readonly knot: Color;
  readonly desk: Color;
  readonly groove: Color;
}
export const TONES: Readonly<Record<Light, Tones>> = {
  night: { wall: 'night5', seam: 'night3', knot: 'night4', desk: 'wood2', groove: 'brown' },
  day: { wall: 'paper2', seam: 'paper3', knot: 'paper3', desk: 'wood', groove: 'wood2' },
};

export function room(s: Surface, desk: number, { wall, seam, knot, desk: top, groove }: Tones): void {
  const random = sequence(77);
  const upTo = (n: number) => Math.floor(random() * n);
  s.rect(0, 0, s.width, desk, wall);
  for (let x = 0; x < s.width; x += 26) {
    s.rect(x, 0, 1, desk, seam);
    for (let k = 0; k < 5; k++) s.rect(x + 4 + upTo(14), upTo(desk), 3 + upTo(6), 1, knot);
  }
  s.rect(0, desk, s.width, s.height - desk, top);
  s.rect(0, desk, s.width, 2, top === 'wood' ? 'paper1' : 'wood');
  s.rect(0, desk + 2, s.width, 1, groove);
  for (let y = desk + 18; y < s.height; y += 22) s.rect(0, y, s.width, 1, groove);
  for (let k = 0; k < (s.width * (s.height - desk)) / 520; k++) s.rect(upTo(s.width), desk + 4 + upTo(s.height - desk), 5 + upTo(12), 1, groove);
}

export function beam(s: Surface, from: number, to: number, low: number): void {
  const step = Math.sign(to - from);
  const length = Math.abs(to - from);
  for (let i = 0; i <= length; i++) {
    const x = from + step * i;
    const y = Math.round(low - ((low + 8) * i) / length);
    s.rect(x, y, 1, 11, 'brown');
    s.rect(x, y, 1, 1, 'wood2');
    s.rect(x, y + 9, 1, 2, 'brown3');
  }
}

export function roundWindow(s: Surface, cx: number, cy: number, r: number, light: Light, sky: Sky = NOON): void {
  for (let j = -r - 3; j <= r + 3; j++) {
    for (let i = -r - 3; i <= r + 3; i++) {
      const d = Math.hypot(i, j);
      if (d >= r && d < r + 3) s.dot(cx + i, cy + j, i + j < 0 ? 'wood2' : 'brown2');
    }
  }
  drawSky(s, cx, cy, r, light, sky);
  s.rect(cx - r, cy, r * 2, 1, 'brown2');
  s.rect(cx, cy - r, 1, r * 2, 'brown2');
}

const BOOKS: readonly (readonly [Color, number, number])[] = [
  ['red2', 12, 34], ['green', 13, 30], ['navy', 12, 36], ['gold', 13, 31], ['lilac2', 12, 33], ['night3', 12, 29], ['night3', 12, 34],
];

function shelf(s: Surface, x: number, y: number, books: number): void {
  let at = x + 8;
  for (const [color, width, height] of BOOKS.slice(0, books)) {
    s.rect(at, y - height, width, height, color);
    s.rect(at, y - height, 1, height, 'wood');
    s.rect(at + width - 1, y - height, 1, height, 'brown3');
    s.rect(at + 2, y - height + 4, width - 4, 3, 'paper1');
    s.rect(at + 2, y - 5, width - 4, 1, 'gold');
    at += width;
  }
  s.rect(x, y, at - x + 8, 3, 'wood2');
  s.rect(x, y, at - x + 8, 1, 'wood');
  s.rect(x, y + 3, at - x + 8, 2, 'brown3');
}

export function lamp(s: Surface, x: number, y: number, height: number, on: boolean): void {
  s.rect(x - 11, y + height - 4, 24, 4, 'green2');
  s.rect(x - 9, y + height - 5, 20, 1, 'green');
  s.rect(x, y + 12, 3, height - 16, 'gold2');
  s.rect(x, y + 12, 1, height - 16, 'gold');
  for (let j = 0; j < 14; j++) {
    const half = 8 + j;
    s.rect(x + 1 - half, y + j, half * 2 + 1, 1, j === 13 ? 'green2' : 'green');
    s.rect(x + 3 - half, y + j, 3, 1, 'sky2');
    s.rect(x + half - 3, y + j, 4, 1, 'green2');
  }
  s.rect(x - 14, y + 14, 31, 2, on ? 'glow' : 'silver2');
  if (on) s.rect(x - 5, y + 16, 13, 2, 'white');
}

function cup(s: Surface, x: number, y: number): void {
  s.rect(x, y, 14, 11, 'silver');
  s.rect(x + 10, y, 4, 11, 'silver2');
  s.rect(x + 1, y, 12, 2, 'brown');
  s.rect(x + 14, y + 2, 4, 1, 'silver2');
  s.rect(x + 17, y + 2, 1, 6, 'silver2');
  s.rect(x + 14, y + 7, 4, 1, 'silver2');
  s.rect(x - 2, y + 11, 20, 2, 'silver2');
}

/** Madeira clara ao sol pede mais luz para aparecer. */
const POWER: Readonly<Record<Tone, number>> = { warm: 1.7, cool: 1.7, sun: 4.6 };

/** O feixe da janela sobre a parede e a mesa: o mesmo que cai no caderno. */
function shine(s: Surface, beam: Beam, light: Light, sky: Sky): void {
  const tone: Tone = light === 'night' ? 'cool' : lowSun(sky) ? 'warm' : 'sun';
  const power = tone === 'warm' ? 3 : POWER[tone];
  for (let y = beam.y; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) s.lift(x, y, tone, beamAt(beam, x, y) * power * (1 - (0.4 * (y - beam.y)) / beam.length));
  }
}

/** Abajur aceso, depois da sombra: halo quente na parede, poça de luz na mesa e a lâmpada por cima. */
function lampLight(s: Surface, x: number, y: number, height: number): void {
  s.glow({ x: x + 1, y: y + 15, radius: 80 }, 'warm', 3.4);
  s.shaft(x - 14, y + 17, 30, 0, height, 'warm', 1.6);
  lamp(s, x, y, height, true);
}

/** Com o sol baixo o sótão escurece um pouco, e a luz da janela aparece mais. */
const dusk = (sky: Sky): number => (lowSun(sky) ? 1.7 : 1);

/** Sombra de um objeto na mesa: foge da janela e estica com o sol baixo. */
function cast(s: Surface, x: number, y: number, width: number, long: number, sky: Sky): void {
  const slant = slantOf(sky);
  const length = Math.round(long * (0.7 + Math.abs(sky.at - 0.5) * 1.6));
  for (let i = 0; i < length; i++) s.dim(Math.round(x + slant * i), y + Math.round(i * 0.35), width, i > length * 0.7 ? 1 : 2);
}

/** Quem recebe a luta: o lugar do chefe e onde estão as peças da tela, para nada ficar atrás delas. */
export interface Host {
  readonly place: Place;
  readonly busy: readonly Area[];
}

/** A mesa de perto, durante a luta: pouca parede e a luz do abajur sobre o tabuleiro. Com `host`, é a mesa do chefe. */
export function drawDesk(width: number, height: number, light: Light, sky: Sky = NOON, host?: Host): Surface {
  const s = new Surface(width, height);
  const wide = width >= 300 && width > height;
  const middle = Math.floor(width / 2);
  const desk = wide ? Math.min(60, Math.floor(height * 0.24)) : 40;
  const lampX = Math.max(30, middle - 150);
  const night = light === 'night';
  room(s, desk, host === undefined ? TONES[light] : tableTones(host.place, light));
  if (host !== undefined) drawCloth(s, host.place, desk + 8, light);
  if (wide) {
    if (width >= 560) shelf(s, middle + 200, desk - 12, 5);
    if (host === undefined) {
      cast(s, Math.min(width - 40, middle + 160), height - 24, 14, 22, sky);
      cup(s, Math.min(width - 40, middle + 160), height - 34);
    }
    lamp(s, lampX, desk - 50, 62, night);
  }
  for (const { sprite, x, y } of host === undefined ? [] : deskSpots(host.place, [...host.busy, { x: lampX - 16, y: 0, w: 36, h: desk + 14 }], width, height, desk)) {
    const size = sprite.poses.item.length * 2;
    cast(s, x + Math.round(size * 0.2), y + size - 5, Math.round(size * 0.6), size * 0.6, sky);
    stamp(s, sprite, 'item', x, y, 2);
  }
  const lamps: Lamp[] = [wide ? { x: middle, y: Math.floor(height * 0.4), radius: 235 } : { x: Math.floor(width * 0.35), y: Math.floor(height * 0.42), radius: 260 }];
  s.shade(lamps, night ? 3.4 : dusk(sky));
  if (night && wide) lampLight(s, lampX, desk - 50, 62);
  else if (night) s.glow({ x: Math.floor(width * 0.35), y: 0, radius: 90 }, 'warm', 2);
  shine(s, beamOf('desk', width, height, sky), light, sky);
  return s;
}

/** A mesa da loja: parede baixa com abajur, estante e xícara; as cartas ficam na madeira. */
export function drawStall(width: number, height: number, light: Light, sky: Sky = NOON): Surface {
  const s = new Surface(width, height);
  const wide = width >= 300;
  const middle = Math.floor(width / 2);
  const desk = wide ? Math.min(66, Math.floor(height * 0.26)) : 40;
  const lampX = wide ? Math.max(24, middle - 188) : 20;
  const night = light === 'night';
  room(s, desk, TONES[light]);
  if (wide) {
    beam(s, width - 1, Math.round(width * 0.8), 40);
    if (width >= 380) shelf(s, middle + 40, desk - 14, 6);
    lamp(s, lampX, desk - 52, 60, night);
  }
  s.shade([{ x: wide ? middle - 40 : middle, y: Math.floor(height * 0.45), radius: wide ? 250 : 240 }], night ? 3.3 : dusk(sky));
  if (night && wide) lampLight(s, lampX, desk - 52, 60);
  else if (night) s.glow({ x: middle, y: 0, radius: 90 }, 'warm', 2);
  shine(s, beamOf('stall', width, height, sky), light, sky);
  return s;
}

export function drawAttic(width: number, height: number, light: Light, sky: Sky = NOON): Surface {
  const s = new Surface(width, height);
  const wide = width >= 300;
  const middle = Math.floor(width / 2);
  const desk = wide ? Math.floor(height * 0.45) : Math.min(100, Math.floor(height * 0.26));
  const lampX = wide ? Math.max(24, middle - 190) : 30;
  const lampY = wide ? desk - 52 : Math.max(4, desk - 66);
  const pane = paneOf(width);
  room(s, desk, TONES[light]);
  beam(s, 0, Math.round(width * 0.3), wide ? 70 : 44);
  beam(s, width - 1, Math.round(width * 0.7), wide ? 70 : 44);
  roundWindow(s, pane.x, pane.y, pane.radius, light, sky);
  shelf(s, wide ? middle - 80 : 58, wide ? 50 : 66, wide ? 7 : 4);
  if (wide) {
    cast(s, Math.max(14, lampX - 14), height - 38, 14, 22, sky);
    cup(s, Math.max(14, lampX - 14), height - 48);
  }
  const lampHeight = wide ? 66 : 62;
  lamp(s, lampX, lampY, lampHeight, light === 'night');
  const glow: Lamp = { x: lampX + 20, y: lampY + 60, radius: wide ? 230 : 200 };
  if (light === 'night') {
    s.shade([glow, { x: pane.x, y: pane.y, radius: pane.radius * 2.2 }], 3.5);
    s.glow({ x: pane.x, y: pane.y, radius: pane.radius * 2 }, 'cool', 2);
    shine(s, beamOf('attic', width, height, sky), light, sky);
    lampLight(s, lampX, lampY, lampHeight);
  } else {
    s.shade([{ x: pane.x, y: pane.y + 40, radius: width * (lowSun(sky) ? 0.55 : 1.2) }], dusk(sky));
    s.glow({ x: pane.x, y: pane.y, radius: pane.radius * 2 }, 'warm', 2);
    shine(s, beamOf('attic', width, height, sky), light, sky);
  }
  return s;
}

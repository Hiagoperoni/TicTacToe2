/**
 * O mapa desenhado (SPEC-023 §2.7): ilhas de papel limpo num mar de tinta. Só recebe `MapView`:
 * o que o jogador não pode saber não tem como aparecer aqui.
 */

import type { EnemyId, MapChoice, MapNode, MapView } from '@ttt/shared/contracts';
import { FOE_SPRITES } from '../characters/blots';
import { ENEMY_SPRITES } from '../characters/enemies';
import { HERO } from '../characters/hero';
import type { Color } from './palette';
import { coastAt, isleSpots, printAt } from './places/place-art';
import { PLACES, type Place } from './places/places';
import { lurk, stamp } from './stamp';
import { bayer, Surface } from './surface';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Caminho em S, em partes da folha, conforme quantos passos a ilha tem. */
const PATHS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  3: [[0.2, 0.76], [0.52, 0.64], [0.72, 0.3]],
  4: [[0.16, 0.76], [0.42, 0.62], [0.72, 0.66], [0.62, 0.3]],
  6: [[0.13, 0.78], [0.33, 0.62], [0.56, 0.76], [0.8, 0.64], [0.64, 0.36], [0.36, 0.28]],
};
const NODE = 14;
/** Distância entre os dois pontos de um desvio. */
const FORK = { x: 9, y: 17 } as const;
const TILE = 24;

const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));

export interface MapLayout {
  /** Luta ou loja em curso, ao voltar para o mapa no meio dela. */
  readonly current: Point | null;
  /** Pontos já vencidos, em ordem. */
  readonly past: readonly Point[];
  /** Uma posição por opção à vista. */
  readonly choices: readonly Point[];
  /** Pontos entre a escolha de agora e o chefe: só o lugar, nunca o que há neles. */
  readonly hidden: readonly Point[];
  /** Onde o chefe espera; `null` escolhendo a ilha ou com ele já vencido. */
  readonly boss: Point | null;
}

export function layoutOf(view: MapView, resting: boolean, width: number, height: number): MapLayout {
  if (view.boss === null) {
    const one = view.choices.length === 1;
    // Com uma ilha só, a fechada ocupa o outro lado.
    return { past: [], current: null, hidden: [], choices: view.choices.map((_, i) => ({ x: Math.round(width * (one ? 0.3 : 0.27 + i * 0.46)), y: Math.round(height * (one || i === 0 ? 0.38 : 0.46)) })), boss: null };
  }
  const path = PATHS[view.steps] ?? PATHS[6]!;
  const at = (i: number): Point => {
    const [x, y] = path[Math.min(i, path.length - 1)]!;
    return { x: Math.round(x * width), y: Math.round(y * height) };
  };
  const here = view.visited.length - (resting ? 1 : 0);
  const spot = at(here);
  const choices = view.choices.map((_, i): Point => {
    if (view.choices.length === 1) return spot;
    const side = i === 0 ? -1 : 1;
    return { x: clamp(spot.x + side * FORK.x, NODE + 2, width - NODE - 2), y: clamp(spot.y + side * FORK.y, NODE + 2, height - NODE - 3) };
  });
  return { past: view.visited.slice(0, here).map((_, i) => at(i)), current: resting ? spot : null, choices, hidden: Array.from({ length: Math.max(0, (view.stepsToBoss ?? 0) - 1) }, (_, i) => at(here + 1 + i)), boss: view.stepsToBoss === null || view.stepsToBoss === 0 ? null : at(here + view.stepsToBoss) };
}

/** Fora das ilhas, o mar é de tinta. */
const INK_SEA: Place['sea'] = ['ink', 'night1', 'night3', 'night2'];
function sea(s: Surface, [deep, haze, crest, glint]: Place['sea'] = INK_SEA): void {
  s.rect(0, 0, s.width, s.height, deep);
  s.dither(0, 0, s.width, s.height, haze, 5);
  for (let y = 6; y < s.height - 2; y += 13) {
    for (let x = (y * 7) % 31; x < s.width - 9; x += 41) {
      s.rect(x, y, 8, 1, crest);
      s.rect(x + 3, y + 1, 8, 1, glint);
    }
  }
}

/** Ilha com o contorno, o chão e a estampa de quem mora nela; `inked` está coberta de tinta; sem dono, é papel. */
function isle(s: Surface, cx: number, cy: number, rx: number, ry: number, shape: number, { inked = false, place }: { readonly inked?: boolean; readonly place?: Place } = {}): void {
  const [top, edge, side, foam]: readonly Color[] = inked ? ['night2', 'night3', 'night0', 'night3'] : (place?.land ?? ['paper', 'paper1', 'paper3', 'lilac2']);
  for (let j = -ry - 6; j <= ry + 10; j++) {
    for (let i = -rx - 6; i <= rx + 6; i++) {
      const a = Math.atan2(j / ry, i / rx);
      const reach = coastAt(place?.coast ?? 'blob', a, shape);
      const d = Math.hypot(i / rx, j / ry) / reach;
      const below = Math.hypot(i / rx, (j - 4) / ry) / reach;
      const [x, y] = [cx + i, cy + j];
      if (d < 1) s.dot(x, y, d > 0.93 ? edge! : (d < 0.88 && !inked ? (place === undefined ? ((cy + j) % 9 === 0 ? 'rule' : undefined) : printAt(place, i + rx, j + ry)) : undefined) ?? top!);
      else if (below < 1) s.dot(x, y, side!);
      else if (below < 1.1 && bayer(x, y) < 8) s.dot(x, y, foam!);
    }
  }
}

function trail(s: Surface, points: readonly Point[], color: Color): void {
  points.slice(1).forEach((to, k) => {
    const from = points[k]!;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    for (let t = 0; t < length; t += 7) s.rect(Math.round(from.x + ((to.x - from.x) * t) / length), Math.round(from.y + ((to.y - from.y) * t) / length), 3, 2, color);
  });
}

function disc(s: Surface, { x, y }: Point, radius: number, fill: Color, edge: Color): void {
  for (let j = -radius; j <= radius; j++) {
    for (let i = -radius; i <= radius; i++) {
      const d = Math.hypot(i, j);
      if (d <= radius + 0.3) s.dot(x + i, y + j, d > radius - 1.4 ? edge : fill);
    }
  }
}

function stall(s: Surface, { x, y }: Point): void {
  s.rect(x - 9, y, 19, 8, 'brown');
  s.rect(x - 9, y, 19, 1, 'wood');
  s.rect(x - 9, y - 7, 1, 8, 'brown2');
  s.rect(x + 9, y - 7, 1, 8, 'brown2');
  for (let i = 0; i < 7; i++) s.rect(x - 10 + i * 3, y - 9, 3, 5 + (i % 2), i % 2 === 1 ? 'white' : 'red');
  disc(s, { x, y: y + 4 }, 2, 'gold', 'gold2');
}

/** Ponto vencido: um X, como no jogo. */
function crossed(s: Surface, p: Point): void {
  disc(s, p, 7, 'paper1', 'paper3');
  for (let i = -3; i <= 3; i++) {
    s.rect(p.x + i, p.y + i, 2, 1, 'navy');
    s.rect(p.x - i, p.y + i, 2, 1, 'navy');
  }
}

/** Ponto que ainda não se vê: um pingo de tinta com um "?". */
function blotted(s: Surface, p: Point): void {
  disc(s, p, 8, 'night4', 'night5');
  for (const [x, y, w, h] of [[-2, -4, 4, 1], [-3, -3, 1, 2], [2, -3, 1, 2], [0, -1, 2, 1], [0, 0, 1, 2], [0, 3, 1, 1]] as const) s.rect(p.x + x, p.y + y, w, h, 'glow');
}

/** Cantos dourados em volta do que está escolhido. */
function brackets(s: Surface, { x, y }: Point, half: number): void {
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    for (let i = 0; i < 8; i++) {
      s.rect(x + sx * (half - i), y + sy * half, 2, 2, 'gold');
      s.rect(x + sx * half, y + sy * (half - i), 2, 2, 'gold');
    }
  }
}

function photo(s: Surface, { x, y }: Point, enemy: EnemyId, inked = false): void {
  s.rect(x - 16, y - 16, 32, 32, inked ? 'night4' : 'white');
  s.rect(x - 14, y - 14, 28, 28, inked ? 'night1' : 'sky');
  s.dither(x - 14, y + 2, 28, 12, inked ? 'night0' : 'sky2', 8);
  stamp(s, ENEMY_SPRITES[enemy], 'idle', x - TILE / 2, y - TILE / 2, 1, inked ? 'night0' : undefined);
}

function node(s: Surface, p: Point, choice: MapChoice | MapNode): void {
  if (choice.kind === 'fight' && choice.rank === 'boss') return photo(s, p, choice.enemy);
  s.dither(p.x - NODE + 2, p.y + NODE - 4, NODE * 2, 7, 'paper3', 8);
  disc(s, p, NODE, 'wood', 'brown2');
  disc(s, p, NODE - 3, 'paper1', 'wood2');
  if (choice.kind === 'shop') stall(s, p);
  else if (choice.kind === 'fight') stamp(s, FOE_SPRITES[choice.rank][choice.enemy], 'idle', p.x - TILE / 2, p.y - TILE / 2 - 1);
}

export interface MapScene {
  readonly view: MapView;
  /** Há luta ou loja em curso. */
  readonly resting: boolean;
  /** Opção em foco; `null` = nenhuma ainda. */
  readonly chosen: number | null;
  /** De 0 a 1: quanto Dona Ana já andou até o ponto escolhido. */
  readonly walk?: number;
}

export function drawMapArt({ view, resting, chosen, walk = 0 }: MapScene, width: number, height: number): Surface {
  const s = new Surface(width, height);
  const { past, current, hidden, choices, boss } = layoutOf(view, resting, width, height);
  const goal = walk === 0 || chosen === null ? undefined : choices[chosen];
  const ana = (from: Point): void => {
    // A caminho do ponto escolhido, aos pulinhos.
    const p = goal === undefined ? from : { x: Math.round(from.x + (goal.x - from.x) * walk), y: Math.round(from.y + (goal.y - from.y) * walk - Math.abs(Math.sin(walk * Math.PI * 4)) * 5) };
    stamp(s, HERO, goal === undefined ? 'calm' : 'happy', clamp(p.x - TILE / 2, 1, width - TILE - 1), clamp(p.y - TILE - 2, 1, height - TILE - 1));
  };
  const place = view.boss === null ? undefined : PLACES[view.boss];
  sea(s, place?.sea);
  if (view.boss === null) {
    const [rx, ry] = [Math.round(width * 0.2), Math.round(height * 0.25)];
    const home: Point = { x: Math.round(width / 2), y: Math.round(height * 0.9) };
    choices.forEach((p) => trail(s, [home, p], 'glow'));
    isle(s, home.x, home.y, Math.round(width * 0.2), Math.round(height * 0.12), 1);
    choices.forEach((p, i) => {
      const choice = view.choices[i]!;
      const own = choice.kind === 'island' ? PLACES[choice.boss] : undefined;
      isle(s, p.x, p.y, rx, ry, 2 + i * 3, own === undefined ? {} : { place: own });
      // O maior fica para o mapa da ilha: aqui o dono já aparece na foto.
      own?.decor.slice(1, 3).forEach((sprite, k) => stamp(s, sprite, 'item', p.x + (k === 0 ? -rx + 4 : rx - 20), p.y + (k === 0 ? Math.round(ry * 0.3) : -Math.round(ry * 0.5) - 6)));
    });
    if (view.locked !== null) {
      const p: Point = { x: Math.round(width * 0.73), y: Math.round(height * 0.46) };
      isle(s, p.x, p.y, rx, ry, 5, { inked: true });
      photo(s, p, view.locked, true);
    }
    choices.forEach((p, i) => {
      const choice = view.choices[i]!;
      if (choice.kind === 'island') photo(s, p, choice.boss);
    });
    ana(home);
  } else {
    isle(s, Math.round(width / 2), Math.round(height * 0.52), Math.round(width * 0.45), Math.round(height * 0.42), 2, { place: place! });
    isleSpots(place!, [...past, ...choices, ...hidden, ...[current, boss].filter((p) => p !== null)], width, height).forEach(({ sprite, x, y }) => stamp(s, sprite, 'item', x, y));
    const path = place!.trail;
    const last = past[past.length - 1] ?? { x: Math.round(width * 0.06), y: Math.round(height * 0.9) };
    trail(s, past, path);
    choices.forEach((p) => trail(s, [last, p], path));
    past.forEach((p) => crossed(s, p));
    if (current !== null) {
      trail(s, [last, current], path);
      node(s, current, view.visited[view.visited.length - 1]!);
    }
    hidden.forEach((p) => blotted(s, p));
    // O chefe espera na penumbra: a ficha dele já foi lida ao escolher a ilha.
    if (boss !== null) lurk(s, ENEMY_SPRITES[view.boss], 'idle', boss.x - TILE / 2, boss.y - TILE / 2);
    if (walk === 0) ana(last);
    choices.forEach((p, i) => node(s, p, view.choices[i]!));
    if (walk > 0) ana(last);
  }
  const focus = current ?? (chosen === null ? undefined : choices[chosen]);
  if (focus !== undefined) brackets(s, focus, view.boss === null ? 20 : NODE + 4);
  return s;
}

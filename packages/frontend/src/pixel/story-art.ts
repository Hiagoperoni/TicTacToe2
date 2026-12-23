/** Os 5 quadros da abertura (SPEC-022 §4.3), na mesma folha de pixels do cenário. */

import { FIRST_ENEMIES } from '@ttt/shared/run';
import { ENEMY_SPRITES } from '../characters/enemies';
import { HERO } from '../characters/hero';
import type { HeroPose, Sprite } from '../characters/types';
import { TONES, beam, room, roundWindow } from './attic';
import type { Color } from './palette';
import { Surface } from './surface';

export const STORY_WIDTH = 200;
export const STORY_HEIGHT = 68;
export const STORY_FRAMES = [1, 2, 3, 4, 5] as const;
export type StoryFrame = (typeof STORY_FRAMES)[number];

const MIDDLE = STORY_WIDTH / 2;

/** Carimba um personagem; `scale` 2 para quem está em primeiro plano. */
function stamp<Pose extends string>(s: Surface, sprite: Sprite<Pose>, pose: Pose, x: number, y: number, scale: number): void {
  sprite.poses[pose].forEach((row, j) =>
    Array.from(row).forEach((letter, i) => {
      const token = sprite.palette[letter];
      if (token !== undefined) s.rect(x + i * scale, y + j * scale, scale, scale, token.slice('var(--px-'.length, -1) as Color);
    }),
  );
}

const hero = (s: Surface, pose: HeroPose, x: number, y = STORY_HEIGHT - 48) => stamp(s, HERO, pose, x, y, 2);

function page(s: Surface, x: number, y: number, width: number, height: number): void {
  s.rect(x, y, width, height, 'paper');
  for (let line = y + 9; line < y + height; line += 9) s.rect(x, line, width, 1, 'rule');
}

/** X e bola em blocos de 1 px, `size` de lado. */
function cross(s: Surface, x: number, y: number, size: number, color: Color): void {
  for (let i = 0; i < size; i++) {
    s.rect(x + i, y + i, 2, 1, color);
    s.rect(x + size - 1 - i, y + i, 2, 1, color);
  }
}

function ring(s: Surface, x: number, y: number, size: number, color: Color): void {
  s.rect(x + 2, y, size - 4, 2, color);
  s.rect(x + 2, y + size - 2, size - 4, 2, color);
  s.rect(x, y + 2, 2, size - 4, color);
  s.rect(x + size - 2, y + 2, 2, size - 4, color);
}

function attic(s: Surface): void {
  room(s, 48, TONES.night);
  beam(s, 0, 66, 34);
  roundWindow(s, 152, 22, 15, 'night');
  s.shade([{ x: MIDDLE, y: 44, radius: 62 }, { x: 152, y: 22, radius: 34 }], 3);
  s.glow({ x: 152, y: 22, radius: 32 }, 'cool', 2);
  s.shaft(140, 38, 24, -0.8, 30, 'cool', 2);
  hero(s, 'calm', 54);
  // O caderno na mesa, com o pó levantando.
  s.rect(112, 53, 34, 8, 'ink');
  s.rect(113, 53, 32, 6, 'red2');
  s.rect(113, 53, 32, 1, 'red');
  s.rect(114, 59, 31, 2, 'paper1');
  for (const [x, y] of [[116, 47], [122, 42], [129, 46], [135, 39], [141, 45], [126, 36]] as const) s.dot(x, y, 'glow');
}

function champion(s: Surface): void {
  s.rect(0, 0, s.width, s.height, 'paper1');
  page(s, 20, 0, 160, s.height);
  s.rect(30, 0, 1, s.height, 'margin');
  const [left, top] = [MIDDLE - 29, 5];
  for (const at of [19, 39]) {
    s.rect(left + at, top, 1, 58, 'ink');
    s.rect(left, top + at, 58, 1, 'ink');
  }
  for (const at of [0, 1, 2]) cross(s, left + 4 + at * 20, top + 4 + at * 20, 11, 'navy');
  ring(s, left + 44, top + 4, 11, 'red');
  ring(s, left + 4, top + 44, 11, 'red');
  for (let i = -3; i < 61; i++) s.rect(left + i, top + i, 3, 1, 'gold2');
}

function blankPage(s: Surface): void {
  room(s, 0, TONES.night);
  s.shade([{ x: MIDDLE + 30, y: 34, radius: 70 }], 3);
  s.rect(35, 4, 130, 62, 'brown3');
  s.rect(37, 4, 126, 59, 'red2');
  page(s, 40, 6, 59, 54);
  page(s, 101, 6, 59, 54);
  s.rect(99, 6, 2, 54, 'paper2');
  // A de lá está cheia; a de cá, em branco e na luz.
  for (const [x, y] of [[45, 10], [63, 10], [81, 10], [45, 28], [81, 28], [63, 46]] as const) cross(s, x, y, 9, 'night4');
  for (const [x, y] of [[63, 28], [45, 46], [81, 46]] as const) ring(s, x, y, 9, 'night4');
  s.glow({ x: 131, y: 33, radius: 62 }, 'warm');
  for (const [x, y] of [[172, 14], [178, 36], [169, 52], [26, 22]] as const) s.dot(x, y, 'glow');
}

function ink(s: Surface): void {
  page(s, 0, 0, s.width, s.height);
  hero(s, 'alert', MIDDLE - 24, 8);
  // A tinta sobe em degraus: rala em cima, cheia embaixo.
  for (let y = 26; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const wave = Math.abs(((x + 7) % 34) - 17) / 2 + Math.abs(((x + 3) % 13) - 6) / 2;
      const depth = y - 34 - wave;
      if (depth > 0) s.dither(x, y, 1, 1, 'ink', depth * 1.3);
    }
  }
}

function pageWorld(s: Surface): void {
  page(s, 0, 0, s.width, s.height);
  s.rect(0, 58, s.width, 1, 'ink');
  s.dither(0, 59, s.width, 9, 'paper2', 8);
  hero(s, 'clever', 24, 12);
  FIRST_ENEMIES.forEach((id, i) => stamp(s, ENEMY_SPRITES[id], 'idle', 70 + i * 20, 35, 1));
}

const FRAMES: Readonly<Record<StoryFrame, (s: Surface) => void>> = { 1: attic, 2: champion, 3: blankPage, 4: ink, 5: pageWorld };

export function drawStory(frame: StoryFrame): Surface {
  const s = new Surface(STORY_WIDTH, STORY_HEIGHT);
  FRAMES[frame](s);
  return s;
}

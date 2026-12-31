/** Quadros dos cinco finais (SPEC-030 §2.8, SPEC-039 §5), na mesma folha de pixels da abertura. */

import { PIECES_2 } from '../battle/fx/set-pieces-2';
import { PIECES_3 } from '../battle/fx/set-pieces-3';
import { ENEMY_SPRITES } from '../characters/enemies';
import { HERO } from '../characters/hero';
import { TONES, beam, room, roundWindow } from './attic';
import { STORY_HEIGHT, STORY_WIDTH, cross, hero, page, ring } from './story-art';
import { stamp } from './stamp';
import { Surface } from './surface';

/** Chefes que encerram a história, e quantos quadros tem o final de cada um. */
export const EPILOGUES = { espelho: 3, autor: 3, bicho: 5, sombra: 3, ferro: 3 } as const;
export type Ending = keyof typeof EPILOGUES;
export const isEnding = (id: string | null): id is Ending => id !== null && id in EPILOGUES;

const MIDDLE = STORY_WIDTH / 2;
const FLOOR = 56;
const girl = (s: Surface, x: number, y = FLOOR - 30, scale = 1) => stamp(s, PIECES_2.girl, 'item', x, y, scale);

function glass(s: Surface, x: number): void {
  s.rect(x, 2, 44, 58, 'wood2');
  s.rect(x, 2, 44, 1, 'wood');
  s.rect(x + 3, 5, 38, 52, 'sky');
  s.dither(x + 3, 5, 38, 20, 'white', 5);
}
function cracks(s: Surface, x: number, y: number): void {
  for (const [dx, dy, n] of [[1, 1, 16], [-1, 1, 14], [1, -1, 13], [-1, -1, 15], [1, 0, 15], [0, 1, 20]] as const) for (let i = 1; i < n; i++) s.dot(x + dx * i + (i % 4 === 0 ? 1 : 0), y + dy * i - (i % 5 === 0 ? 1 : 0), i % 3 === 0 ? 'white' : 'night4');
}
/** Sótão à noite, com o chão onde os dois pisam. */
function night(s: Surface): void {
  room(s, FLOOR - 2, TONES.night);
  beam(s, 0, 66, 34);
}
function book(s: Surface, x: number, y: number): void {
  s.rect(x, y, 52, 8, 'red2');
  s.rect(x + 2, y - 2, 23, 8, 'paper');
  s.rect(x + 27, y - 2, 23, 8, 'paper');
  s.rect(x + 25, y - 1, 2, 8, 'paper2');
}
/** A partida que ficou aberta: a casa que falta é a de baixo, no meio. */
export const LAST_GAME = 'xoxxooo.x';
function lastGame(s: Surface, left: number, top: number, cell: number, done: boolean): void {
  for (const at of [1, 2]) {
    s.rect(left + at * cell - 1, top, 1, cell * 3, 'ink');
    s.rect(left, top + at * cell - 1, cell * 3, 1, 'ink');
  }
  Array.from(LAST_GAME).forEach((mark, i) => {
    const [x, y] = [left + (i % 3) * cell + 3, top + Math.floor(i / 3) * cell + 3];
    if (mark === 'o') ring(s, x, y, cell - 7, 'red');
    else if (mark === 'x' || done) cross(s, x, y, cell - 7, mark === 'x' ? 'navy' : 'lilac');
  });
}

/** Letra corrida do Bento: `rows` linhas, e a última para no meio. */
function scrawl(s: Surface, left: number, top: number, right: number, rows: number, stop: number): void {
  const random = (i: number) => ((i * 37) % 7) + 3;
  for (let row = 0; row < rows; row++) for (let i = 0, x = left; x < (row === rows - 1 ? stop : right); i++, x += random(i + row) + 2) s.rect(x, top + row * 9 + (i % 2), random(i + row), 1 + (i % 3 === 0 ? 1 : 0), 'navy');
}
/** Escada do sótão, descendo para a direita. */
function stairs(s: Surface, x: number, y: number, steps: number): void {
  for (let i = 0; i < steps; i++) {
    s.rect(x + i * 20, y + i * 7, s.width, s.height, 'wood2');
    s.rect(x + i * 20, y + i * 7, s.width, 2, 'wood');
    s.rect(x + i * 20, y + i * 7 + 2, 1, 5, 'brown');
  }
}

const FRAMES: Readonly<Record<Ending, readonly ((s: Surface) => void)[]>> = {
  espelho: [
    (s) => {
      night(s);
      glass(s, MIDDLE - 4);
      girl(s, MIDDLE + 2, 24);
      cracks(s, MIDDLE + 26, 18);
      s.shade([{ x: MIDDLE + 18, y: 32, radius: 66 }], 3);
      s.glow({ x: MIDDLE + 18, y: 30, radius: 38 }, 'cool', 2);
      hero(s, 'alert', 30);
    },
    (s) => {
      night(s);
      s.shade([{ x: MIDDLE, y: 34, radius: 72 }], 3);
      s.glow({ x: MIDDLE, y: 40, radius: 50 }, 'warm', 2);
      hero(s, 'calm', 48);
      girl(s, MIDDLE + 12);
      for (const [x, y] of [[100, 60], [92, 63], [118, 62], [130, 59], [84, 59], [140, 64]] as const) s.rect(x, y, 3, 2, 'sky2');
    },
    (s) => {
      night(s);
      roundWindow(s, 158, 22, 15, 'night');
      s.shade([{ x: MIDDLE + 14, y: 48, radius: 52 }, { x: 158, y: 22, radius: 30 }], 3);
      hero(s, 'calm', 26);
      book(s, MIDDLE - 6, 52);
      s.glow({ x: MIDDLE + 34, y: 50, radius: 26 }, 'warm', 3);
      for (const [x, y] of [[126, 42], [134, 36], [142, 44], [130, 30]] as const) s.dot(x, y, 'glow');
    },
  ],
  autor: [
    (s) => {
      page(s, 0, 0, s.width, s.height);
      s.rect(18, 0, 1, s.height, 'margin');
      s.dither(118, 42, 60, 26, 'ink', 6);
      stamp(s, ENEMY_SPRITES.autor, 'hit', 116, 4, 2);
      for (const [x, y] of [[112, 52], [104, 58], [98, 62], [150, 58], [160, 63]] as const) s.rect(x, y, 3, 3, 'ink');
      hero(s, 'alert', 34, 14);
    },
    (s) => {
      s.rect(0, 0, s.width, s.height, 'night3');
      page(s, 22, 3, 156, 65);
      s.rect(34, 3, 1, 65, 'margin');
      lastGame(s, 44, 12, 15, false);
      scrawl(s, 102, 14, 168, 4, 124);
      s.rect(126, 38, 2, 5, 'ink');
      s.shade([{ x: 116, y: 34, radius: 78 }], 2);
    },
    (s) => {
      night(s);
      s.shade([{ x: 118, y: 44, radius: 46 }], 4);
      // A sombra na parede é maior do que quem a faz.
      stamp(s, PIECES_2.costume, 'item', 128, 0, 2, 'night2');
      hero(s, 'alert', 34);
      book(s, 92, 52);
      s.glow({ x: 118, y: 48, radius: 26 }, 'warm', 2);
    },
  ],
  bicho: [
    (s) => {
      page(s, 0, 0, s.width, s.height);
      s.rect(0, FLOOR + 2, s.width, 1, 'ink');
      s.dither(0, FLOOR + 3, s.width, 9, 'paper2', 8);
      stamp(s, PIECES_2.costume, 'item', 140, FLOOR - 28);
      girl(s, 96, FLOOR - 29);
      hero(s, 'calm', 30, FLOOR - 46);
    },
    (s) => {
      s.rect(0, 0, s.width, s.height, 'night3');
      page(s, 30, 0, 140, s.height);
      s.rect(44, 0, 1, s.height, 'margin');
      lastGame(s, MIDDLE - 30, 5, 20, false);
      s.glow({ x: MIDDLE, y: 55, radius: 15 }, 'warm', 3);
      s.shade([{ x: MIDDLE, y: 40, radius: 74 }], 2);
    },
    (s) => page(s, 0, 0, s.width, s.height),
    (s) => {
      page(s, 0, 0, s.width, s.height);
      lastGame(s, MIDDLE - 27, 6, 18, true);
      girl(s, 138, FLOOR - 25);
      hero(s, 'happy', 14, FLOOR - 43);
      s.rect(0, FLOOR + 5, s.width, 1, 'ink');
      s.glow({ x: MIDDLE, y: 32, radius: 40 }, 'warm', 1);
    },
    (s) => {
      room(s, FLOOR - 2, TONES.day);
      beam(s, 0, 66, 34);
      roundWindow(s, 158, 22, 15, 'day');
      s.shaft(144, 38, 28, -1, 28, 'sun', 2);
      hero(s, 'happy', 40);
      book(s, 104, 52);
      // O ferro de passar, finalmente.
      s.rect(172, 48, 18, 6, 'silver');
      s.rect(176, 44, 11, 2, 'ink');
      s.rect(175, 44, 2, 5, 'ink');
      s.rect(186, 44, 2, 5, 'ink');
      s.rect(170, 53, 21, 2, 'silver2');
    },
  ],
  sombra: [
    (s) => {
      night(s);
      s.shade([{ x: 72, y: 34, radius: 64 }], 4);
      // Luz em cima, sombra curta: cabe debaixo dos chinelos.
      s.shaft(56, 4, 26, 0, 52, 'sun', 2);
      hero(s, 'happy', 44);
      stamp(s, PIECES_3.puddle, 'item', 84, FLOOR - 21);
      stamp(s, PIECES_3.lamp, 'item', 116, FLOOR - 28);
      s.glow({ x: 132, y: 38, radius: 34 }, 'warm', 3);
    },
    (s) => {
      night(s);
      s.shade([{ x: MIDDLE, y: 48, radius: 66 }], 4);
      stamp(s, PIECES_3.lamp, 'item', 134, FLOOR - 28);
      s.glow({ x: 150, y: 38, radius: 36 }, 'warm', 2);
      hero(s, 'calm', 28);
      stamp(s, PIECES_3.puddle, 'item', 72, FLOOR - 53, 2);
      s.glow({ x: 104, y: 50, radius: 26 }, 'cool', 1);
    },
    (s) => {
      room(s, FLOOR - 2, TONES.night);
      roundWindow(s, 34, 22, 15, 'night');
      stairs(s, 74, 48, 5);
      s.shade([{ x: 34, y: 24, radius: 52 }, { x: 116, y: 34, radius: 52 }], 3);
      s.shaft(26, 38, 26, 1.2, 26, 'cool', 2);
      // Lado a lado: a sombra tem o tamanho dela, e a cor da noite na janela.
      stamp(s, HERO, 'calm', 130, 21, 2, 'lilac');
      stamp(s, HERO, 'calm', 131, 22, 2, 'lilac2');
      hero(s, 'calm', 86, 8);
    },
  ],
  ferro: [
    (s) => {
      night(s);
      s.shade([{ x: 128, y: 42, radius: 60 }, { x: 46, y: 40, radius: 40 }], 3);
      hero(s, 'alert', 26);
      stamp(s, ENEMY_SPRITES.ferro, 'hit', 94, FLOOR - 42, 2);
      // O bilhete enrolado no fio.
      s.rect(148, 46, 18, 11, 'paper');
      s.rect(148, 56, 18, 1, 'paper2');
      s.rect(151, 49, 11, 1, 'navy');
      s.rect(151, 52, 7, 1, 'navy');
      s.glow({ x: 156, y: 50, radius: 22 }, 'warm', 2);
    },
    (s) => {
      s.rect(0, 0, s.width, s.height, 'night3');
      page(s, 22, 3, 156, 65);
      s.rect(34, 3, 1, 65, 'margin');
      scrawl(s, 42, 14, 168, 5, 96);
      // O amassado que o ferro ainda não alcançou.
      for (const [x, y, n] of [[132, 10, 26], [146, 24, 30], [138, 44, 20]] as const) for (let i = 0; i < n; i++) s.dot(x + i, y + ((i * 5) % 9), i % 2 === 0 ? 'paper3' : 'paper2');
      s.dither(96, 34, 22, 30, 'white', 7);
      stamp(s, PIECES_3.press, 'item', 104, 32);
      s.glow({ x: 120, y: 48, radius: 30 }, 'warm', 2);
      s.shade([{ x: 104, y: 36, radius: 84 }], 2);
    },
    (s) => {
      room(s, FLOOR - 2, TONES.day);
      beam(s, 0, 66, 34);
      roundWindow(s, 34, 22, 15, 'day');
      stairs(s, 74, 48, 5);
      s.shaft(26, 38, 28, 1.4, 26, 'sun', 2);
      hero(s, 'happy', 92, 8);
      stamp(s, PIECES_3.press, 'item', 132, 26);
      s.glow({ x: 134, y: 34, radius: 34 }, 'warm', 1);
    },
  ],
};

export function drawEpilogue(boss: Ending, frame: number): Surface {
  const s = new Surface(STORY_WIDTH, STORY_HEIGHT);
  FRAMES[boss][frame - 1]!(s);
  return s;
}

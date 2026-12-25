/**
 * Número feito de partes (SPEC-029): o desenho do inimigo é cortado em pedaços — chapéu, ponta,
 * asas — e cada pedaço tem o próprio caminho. Serve para o dano e para a derrota.
 */

import type { EnemyPose, Sprite } from '../../characters/types';
import type { Box, Crew } from './crew';
import type { Point } from './debris';
import { body } from './stage';
import { FLOOR_KEY } from './troupe';

export type Rows = readonly string[];
export type Part = Sprite<'item'>;

export interface Spot {
  /** Retrato do inimigo. */
  readonly home: Box;
  /** Meio do palco onde o número acontece, e largura do desenho. */
  readonly at: Point;
  readonly w: number;
  readonly room: { readonly w: number; readonly h: number };
  readonly ms: number;
  /** De 0 a 1: quanto o golpe tirou. */
  readonly power: number;
  /** Retrato da Dona Ana, de onde ela salta; e o quadrante em jogo, se houver. */
  readonly ana?: Box;
  readonly to?: Box;
}

export interface Skit {
  readonly parts: (sprite: Sprite<EnemyPose>) => readonly Part[];
  /** Um caminho por parte, na mesma ordem. */
  readonly frames: (s: Spot) => readonly Keyframe[][];
  readonly show?: (crew: Crew, s: Spot, sprite: Sprite<EnemyPose>) => void;
}

/** Corpo é todo desenho a partir deste lado; menor é objeto. */
export const RIGID = { body: 40, foe: 24 } as const;

const EMPTY = /[^.]/g;
/** Só as linhas de `from` até antes de `to`; o resto fica vazio, para as partes se encaixarem. */
export const band = (rows: Rows, from: number, to = rows.length): Rows => rows.map((r, y) => (y >= from && y < to ? r : r.replace(EMPTY, '.')));
/** Só as colunas de `from` até antes de `to`. */
export const slice = (rows: Rows, from: number, to: number): Rows => rows.map((r) => '.'.repeat(from) + r.slice(from, to) + '.'.repeat(r.length - to));

/** Tira mordidas redondas do desenho e deixa a polpa na beirada. */
export const bitten = (rows: Rows, bites: readonly (readonly [x: number, y: number, r: number])[]): Rows =>
  rows.map((row, y) =>
    Array.from(row, (c, x) => {
      if (c === '.') return c;
      const near = Math.min(...bites.map(([bx, by, r]) => Math.hypot(x - bx, y - by) - r));
      return near < 0 ? '.' : near < 1 ? 'k' : near < 2.4 ? 'w' : c;
    }).join(''),
  );

export const part = ({ palette }: Sprite<string>, rows: Rows): Part => ({ palette, poses: { item: rows } });

/** Momento, deslocamento em larguras do desenho, giro e escala. */
export type Mid = readonly [offset: number, dx: number, dy: number, turn?: number, sx?: number, sy?: number, extra?: Keyframe];
export const HIDE: Keyframe = { opacity: 0 };

/** `home`: sai do retrato; `back`: volta para ele, com `turn` já dado. Sem os dois, os `mids` vão de 0 a 1. */
export function track(s: Spot, mids: readonly Mid[], { home = false, back = false, turn: spun = 0 }: { readonly home?: boolean; readonly back?: boolean; readonly turn?: number } = {}): Keyframe[] {
  const portrait = (turn: number): string => body(s.home, turn, s.home.w / s.w);
  return [
    ...(home ? [{ offset: 0, opacity: 1, transform: portrait(0), easing: 'ease-out' }] : []),
    ...mids.map(([offset, dx, dy, turn = 0, sx = 1, sy = sx, extra]): Keyframe => ({ offset, opacity: 1, transform: body({ x: s.at.x + dx * s.w, y: s.at.y + dy * s.w }, turn, sx, sy), ...extra })),
    ...(back ? [{ offset: 1, opacity: 1, transform: portrait(spun) }] : []),
  ];
}

/** Ponto do palco em larguras do desenho. */
export const spotAt = (s: Spot, dx: number, dy: number): Point => ({ x: s.at.x + dx * s.w, y: s.at.y + dy * s.w });

export function playSkit(crew: Crew, skit: Skit, s: Spot, sprite: Sprite<EnemyPose>, cast: HTMLElement | null): void {
  skit.frames(s).forEach((frames, i) => {
    const el = cast?.children[i] as HTMLElement | undefined;
    if (el === undefined) return;
    el.style.width = `${s.w}px`;
    el.dataset[FLOOR_KEY] = `${s.at.y + s.w * 0.53}`;
    crew.play(el, frames, s.ms, { fill: 'both' });
  });
  skit.show?.(crew, s, sprite);
}

/** Dano: o inimigo salta do retrato para o lado do tabuleiro, sem tapar a barra de vida. */
export function hurtSpot(home: Box, board: Box, room: Spot['room'], ms: number, power: number): Spot {
  const w = Math.min(home.w * (2.1 + power * 0.7), room.w * 0.42);
  const [dx, dy] = [board.x - home.x, board.y - home.y];
  const aside = Math.abs(dx) > Math.abs(dy);
  const reach = home.w / 2 + w * 0.5;
  const clamp = (v: number, max: number): number => Math.max(w * 0.55, Math.min(max - w * 0.55, v));
  return { home, w, room, ms, power, at: { x: clamp(home.x + (aside ? Math.sign(dx) * reach : 0), room.w), y: Math.max(w * 0.85, clamp(home.y + (aside ? 0 : Math.sign(dy) * reach), room.h)) } };
}

/** Derrota: grande, no meio do tabuleiro. */
export const deathSpot = (home: Box, board: Box, room: Spot['room'], ms: number): Spot => ({ home, at: { x: board.x, y: board.y }, w: Math.min(260, Math.max(120, board.w * 0.5)), room, ms, power: 1 });

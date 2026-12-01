/**
 * UTTT-FEN v1 (SPEC-009 R9.2 · ADR-011 §2): `<grade> <alvo> <vez> <pie> <ply>`.
 * Decodificação estrita: tudo que se deduz da grade (prefixo do quadrante, vez,
 * ply) é conferido; divergência vira erro tipado, nunca correção silenciosa.
 */

import {
  BOARD_COUNT,
  WIN_TABLE,
  bitCount,
  createInitialState,
  hasLine,
  microStatus,
  stateFromBoards,
  type GameState,
  type MicroStatus,
  type Player,
} from '../domain';
import { FEN_TOKENS, NOTATION_LIMITS } from './config';
import { boardName, parseBoardName } from './dan';
import { fail, ok, type Parsed } from './result';

const SIDE = 3;
const PREFIX: Record<MicroStatus, string> = { active: '', wonX: FEN_TOKENS.wonX, wonO: FEN_TOKENS.wonO, tied: FEN_TOKENS.tied };
const PREFIX_RE = /^\[([XON])\]/;
const PLY_RE = /^\d{1,2}$/;
const SIDE_TOKEN: Record<Player, string> = { 1: 'X', 2: 'O' };

function rowText(x: number, o: number, row: number): string {
  let out = '';
  let empty = 0;
  for (let col = 0; col < SIDE; col++) {
    const bit = 1 << (row * SIDE + col);
    const mark = (x & bit) !== 0 ? 'x' : (o & bit) !== 0 ? 'o' : '';
    if (mark === '') {
      empty += 1;
      continue;
    }
    if (empty > 0) out += String(empty);
    empty = 0;
    out += mark;
  }
  return empty > 0 ? out + String(empty) : out;
}

export function toFen(state: GameState): string {
  const quadrants: string[] = [];
  for (let board = 0; board < BOARD_COUNT; board++) {
    const rows = [0, 1, 2].map((row) => rowText(state.x[board] ?? 0, state.o[board] ?? 0, row));
    quadrants.push(PREFIX[microStatus(state, board)] + rows.join(FEN_TOKENS.rowSep));
  }
  const target = state.activeBoard === null ? FEN_TOKENS.free : boardName(state.activeBoard);
  return `${quadrants.join(FEN_TOKENS.quadrantSep)} ${target} ${SIDE_TOKEN[state.player]} ${FEN_TOKENS.noPie} ${state.moveCount}`;
}

export const INITIAL_FEN: string = toFen(createInitialState());

interface Quadrant {
  readonly x: number;
  readonly o: number;
  readonly prefix: string;
}

/** Linha canônica: 3 casas, dígitos 1..3 nunca consecutivos. */
function parseRow(text: string, row: number): { x: number; o: number } | null {
  let x = 0;
  let o = 0;
  let col = 0;
  let lastDigit = false;
  for (const ch of text) {
    if (ch === 'x' || ch === 'o') {
      if (col >= SIDE) return null;
      const bit = 1 << (row * SIDE + col);
      if (ch === 'x') x |= bit;
      else o |= bit;
      col += 1;
      lastDigit = false;
    } else if (ch >= '1' && ch <= '3' && !lastDigit) {
      col += Number(ch);
      lastDigit = true;
    } else return null;
  }
  return col === SIDE ? { x, o } : null;
}

function parseQuadrant(text: string): Quadrant | null {
  const m = PREFIX_RE.exec(text);
  const prefix = m === null ? '' : m[0];
  const rows = text.slice(prefix.length).split(FEN_TOKENS.rowSep);
  if (rows.length !== SIDE) return null;
  let x = 0;
  let o = 0;
  for (let row = 0; row < SIDE; row++) {
    const parsed = parseRow(rows[row] as string, row);
    if (parsed === null) return null;
    x |= parsed.x;
    o |= parsed.o;
  }
  return { x, o, prefix };
}

export function parseFen(text: string): Parsed<GameState> {
  if (typeof text !== 'string') return fail('BAD_FORMAT', 'FEN não é texto');
  if (text.length > NOTATION_LIMITS.fenMax) return fail('TOO_LONG', `FEN com mais de ${NOTATION_LIMITS.fenMax} caracteres`);
  const fields = text.trim().split(/\s+/);
  if (fields.length !== FEN_TOKENS.fields) return fail('BAD_FORMAT', `FEN precisa de ${FEN_TOKENS.fields} campos`);
  const [grid, target, side, pie, ply] = fields as [string, string, string, string, string];

  const quadrants = grid.split(FEN_TOKENS.quadrantSep).map(parseQuadrant);
  if (quadrants.length !== BOARD_COUNT) return fail('BAD_GRID', `grade precisa de ${BOARD_COUNT} quadrantes`);
  const bad = quadrants.findIndex((q) => q === null);
  if (bad >= 0) return fail('BAD_GRID', `quadrante ${boardName(bad)} malformado`);
  const quads = quadrants as Quadrant[];

  const activeBoard = target === FEN_TOKENS.free ? null : parseBoardName(target);
  if (target !== FEN_TOKENS.free && activeBoard === null) return fail('BAD_TARGET', `alvo inválido: ${target}`);
  if (side !== 'X' && side !== 'O') return fail('BAD_SIDE', `vez inválida: ${side}`);
  if (pie !== FEN_TOKENS.noPie) return fail('BAD_PIE', `Pie Rule não suportada na v1: ${pie}`);
  if (!PLY_RE.test(ply)) return fail('BAD_PLY', `ply inválido: ${ply}`);

  let xCount = 0;
  let oCount = 0;
  for (const q of quads) {
    if (hasLine(q.x) && hasLine(q.o)) return fail('INCONSISTENT', 'quadrante com trinca dos dois lados');
    xCount += bitCount(q.x);
    oCount += bitCount(q.o);
  }
  if (Number(ply) !== xCount + oCount) return fail('BAD_PLY', `ply ${ply} ≠ ${xCount + oCount} peças`);
  const diff = xCount - oCount;
  if (diff !== 0 && diff !== 1) return fail('INCONSISTENT', 'X abre: X − O precisa ser 0 ou 1');
  const player: Player = side === 'X' ? 1 : 2;
  if (player !== (diff === 0 ? 1 : 2)) return fail('BAD_SIDE', `vez ${side} não bate com a paridade das peças`);

  let state: GameState;
  try {
    state = stateFromBoards({ x: quads.map((q) => q.x), o: quads.map((q) => q.o), activeBoard, player, moveCount: Number(ply) });
  } catch (cause) {
    return fail('BAD_TARGET', cause instanceof Error ? cause.message : 'alvo inválido');
  }
  if (WIN_TABLE[state.macroX] === 1 && WIN_TABLE[state.macroO] === 1) return fail('INCONSISTENT', 'os dois lados com trinca no macro');
  for (let board = 0; board < BOARD_COUNT; board++) {
    if (PREFIX[microStatus(state, board)] !== quads[board]?.prefix) {
      return fail('INCONSISTENT', `prefixo do quadrante ${boardName(board)} não bate com as peças`);
    }
  }
  if (state.status !== 'in_progress' && activeBoard !== null) return fail('BAD_TARGET', 'partida encerrada não tem alvo');
  return ok(state);
}

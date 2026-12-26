/**
 * Hash de Zobrist de 64 bits (SPEC-011 · ADR-013), mantido como dois inteiros de
 * 32 bits (`hi`/`lo`) para não alocar BigInt. Chaves geradas no carregamento por um
 * gerador determinístico com semente fixa: mesma versão ⇒ mesmas chaves em todo
 * lugar (cliente, worker, servidor), sem tabela de números mágicos no código.
 *
 * Cobre tudo o que distingue duas posições para a regra: as 81 casas (X/O), o
 * estado de cada quadrante (X, O, empatado), o quadrante-alvo (ou jogada livre) e
 * o lado da vez. `moveCount` e `status` são derivados da grade, logo já cobertos.
 */

import { BOARD_COUNT, CELL_BITS } from './constants';
import type { GameState, Move, Player } from './types';

export const ZOBRIST_CONFIG = {
  /** Versão das chaves: mudar a semente invalida qualquer hash persistido. */
  version: 1,
  seed: 0x5eed_0b17,
} as const;

/** Chave de 64 bits em duas metades sem sinal. */
export interface ZobristHash {
  readonly hi: number;
  readonly lo: number;
}

/** splitmix32: gerador minúsculo e de boa difusão, só para fabricar as chaves. */
function keyStream(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
}

const CELLS = BOARD_COUNT * CELL_BITS;
/** Índices na tabela: casas (2×81), quadrantes (3×9), alvo (9), lado (1). */
const CELL_BASE = 0;
const MACRO_BASE = CELL_BASE + 2 * CELLS;
const TARGET_BASE = MACRO_BASE + 3 * BOARD_COUNT;
const SIDE_INDEX = TARGET_BASE + BOARD_COUNT;
const KEY_COUNT = SIDE_INDEX + 1;

const KEYS_HI = new Uint32Array(KEY_COUNT);
const KEYS_LO = new Uint32Array(KEY_COUNT);
{
  const next = keyStream(ZOBRIST_CONFIG.seed);
  for (let i = 0; i < KEY_COUNT; i++) {
    KEYS_HI[i] = next();
    KEYS_LO[i] = next();
  }
}

const cellKey = (player: Player, board: number, cell: number): number =>
  CELL_BASE + (player - 1) * CELLS + board * CELL_BITS + cell;

/** 0 = X, 1 = O, 2 = empatado; -1 = em disputa. */
function macroIndex(state: GameState, board: number): number {
  const bit = 1 << board;
  if ((state.macroX & bit) !== 0) return 0;
  if ((state.macroO & bit) !== 0) return 1;
  if ((state.macroTied & bit) !== 0) return 2;
  return -1;
}

const macroKey = (status: number, board: number): number => MACRO_BASE + status * BOARD_COUNT + board;

/** Hash completo da posição (O(81)); use `hashAfter` dentro de buscas. */
export function hashOf(state: GameState): ZobristHash {
  let hi = 0;
  let lo = 0;
  const xor = (i: number): void => {
    hi ^= KEYS_HI[i] as number;
    lo ^= KEYS_LO[i] as number;
  };
  for (let board = 0; board < BOARD_COUNT; board++) {
    const x = state.x[board] as number;
    const o = state.o[board] as number;
    for (let cell = 0; cell < CELL_BITS; cell++) {
      if (((x >> cell) & 1) !== 0) xor(cellKey(1, board, cell));
      else if (((o >> cell) & 1) !== 0) xor(cellKey(2, board, cell));
    }
    const status = macroIndex(state, board);
    if (status >= 0) xor(macroKey(status, board));
  }
  if (state.activeBoard !== null) xor(TARGET_BASE + state.activeBoard);
  if (state.player === 2) xor(SIDE_INDEX);
  return { hi: hi >>> 0, lo: lo >>> 0 };
}

/**
 * Hash de `next = applyMove(prev, move)` a partir do hash de `prev`, em O(1):
 * só a casa jogada, o quadrante que mudou de estado, o alvo e o lado mudam.
 */
export function hashAfter(prevHash: ZobristHash, prev: GameState, move: Move, next: GameState): ZobristHash {
  let hi = prevHash.hi;
  let lo = prevHash.lo;
  const xor = (i: number): void => {
    hi ^= KEYS_HI[i] as number;
    lo ^= KEYS_LO[i] as number;
  };
  xor(cellKey(prev.player, move.board, move.cell));
  const before = macroIndex(prev, move.board);
  const after = macroIndex(next, move.board);
  if (before !== after) {
    if (before >= 0) xor(macroKey(before, move.board));
    if (after >= 0) xor(macroKey(after, move.board));
  }
  if (prev.activeBoard !== next.activeBoard) {
    if (prev.activeBoard !== null) xor(TARGET_BASE + prev.activeBoard);
    if (next.activeBoard !== null) xor(TARGET_BASE + next.activeBoard);
  }
  if (prev.player !== next.player) xor(SIDE_INDEX);
  return { hi: hi >>> 0, lo: lo >>> 0 };
}

export const sameHash = (a: ZobristHash, b: ZobristHash): boolean => a.hi === b.hi && a.lo === b.lo;

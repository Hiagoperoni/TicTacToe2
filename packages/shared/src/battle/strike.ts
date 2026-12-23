/**
 * Plano do golpe do chefe (SPEC-014 §2.7 · SPEC-017 §2.3): o que ele faria agora. O motor
 * executa exatamente este plano, e a tela mostra o mesmo antes de acontecer.
 */

import type { StrikeKind, TechniqueId, TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, WIN_LINES, bitCount, isBoardResolved, type GameState } from '../domain';
import { applyTechnique } from './techniques';

/** Quadrante aberto com mais peças do jogador (empate: menor índice), ou `null`. */
export function mirrorTarget(game: GameState): number | null {
  let target: number | null = null;
  let most = 0;
  for (let board = 0; board < BOARD_COUNT; board++) {
    if (isBoardResolved(game, board)) continue;
    const pieces = bitCount(game.x[board]!);
    if (pieces > most) {
      most = pieces;
      target = board;
    }
  }
  return target;
}

/** Linhas do tabuleiro maior com dois quadrantes do dono e o terceiro ainda aberto. */
function threats(game: GameState, own: number): number {
  return WIN_LINES.filter((line) => {
    const missing = line.filter((board) => ((own >> board) & 1) === 0);
    return missing.length === 1 && !isBoardResolved(game, missing[0]!);
  }).length;
}

/**
 * Troca que mais atrapalha: menos ameaças do jogador; depois, mais do chefe; depois, a de
 * menor posição. Nunca uma que complete linha: a Permuta copiada desfaz, mas não vence.
 */
function worstSwap(game: GameState): TechniqueUse | null {
  let best: { use: TechniqueUse; mine: number; theirs: number } | null = null;
  for (let a = 0; a < BOARD_COUNT; a++) {
    for (let b = a + 1; b < BOARD_COUNT; b++) {
      const use = { id: 'swap', a, b } as const;
      const after = applyTechnique(game, use);
      if (after === null || after.status !== 'in_progress') continue;
      const mine = threats(after, after.macroX);
      const theirs = threats(after, after.macroO);
      if (best === null || mine < best.mine || (mine === best.mine && theirs > best.theirs)) best = { use, mine, theirs };
    }
  }
  return best?.use ?? null;
}

export function planStrike(game: GameState, kind: StrikeKind, lastTechnique: TechniqueId | null): TechniqueUse | null {
  if (kind === 'none' || kind === 'rush') return null;
  const id = kind === 'echo' ? (lastTechnique ?? 'invert') : kind;
  if (id === 'swap') return worstSwap(game);
  const board = mirrorTarget(game);
  return board === null || applyTechnique(game, { id, board }) === null ? null : { id, board };
}

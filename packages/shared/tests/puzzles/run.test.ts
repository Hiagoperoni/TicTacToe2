import { describe, expect, it } from 'vitest';
import type { Puzzle, PuzzleRunState } from '@ttt/shared/contracts';
import { applyMove, isLegalMove, legalMoves, type Move } from '@ttt/shared/domain';
import { parseFen, toDan } from '@ttt/shared/notation';
import {
  PUZZLE_PACK,
  bestDefense,
  lineOf,
  minimalWin,
  moveWins,
  newBudget,
  playRun,
  puzzlesOfLevel,
  solutionRecord,
  startRun,
  winningMoves,
} from '@ttt/shared/puzzles';
import { buildReplay } from '@ttt/shared/notation';

const NODES = 2_000_000;
const first = (level: 1 | 2 | 3 | 4): Puzzle => puzzlesOfLevel(PUZZLE_PACK, level)[0] as Puzzle;

/** Joga a linha do atacante a partir do estado atual, deixando o oponente responder. */
function playLine(puzzle: Puzzle): PuzzleRunState {
  const line = lineOf(puzzle);
  let run = startRun(puzzle);
  for (let i = 0; i < line.length; i += 2) run = playRun(run, line[i] as Move);
  return run;
}

describe('partida do puzzle (SPEC-010 I5)', () => {
  it.each([1, 2, 3, 4] as const)('linha gravada resolve o nível %i', (level) => {
    const run = playLine(first(level));
    expect(run.status).toBe('solved');
    expect(run.movesLeft).toBeLessThanOrEqual(1); // 1 quando a defesa forçada trava o tabuleiro (desempate)
    expect(run.state.winner).toBe(run.attacker);
  });

  it('lance que não força a vitória falha e o estado mostra esse lance', () => {
    const p = first(2);
    const run = startRun(p);
    const wrong = legalMoves(run.state).find((m) => !moveWins(run.state, m, 2, newBudget(NODES))) as Move;
    const after = playRun(run, wrong);
    expect(after.status).toBe('failed');
    expect(after.lastMove).toEqual(wrong);
    expect(after.played).toEqual([wrong]);
    expect(playRun(after, legalMoves(after.state)[0] as Move)).toBe(after); // fim de jogo: nada muda
  });

  it('lance ilegal é ignorado', () => {
    const run = startRun(first(1));
    const illegal = { board: 9, cell: 9 };
    expect(playRun(run, illegal)).toBe(run);
  });

  it('alternativa que mantém a vitória forçada também vale (julga pela prova, não pela linha)', () => {
    let found = false;
    for (const p of PUZZLE_PACK.filter((x) => x.winIn >= 2)) {
      const run1 = playRun(startRun(p), lineOf(p)[0] as Move);
      if (run1.status !== 'playing') continue;
      const wins = winningMoves(run1.state, run1.movesLeft, newBudget(NODES));
      const scripted = lineOf(p)[2];
      const alt = wins.find((m) => scripted === undefined || toDan(m) !== toDan(scripted));
      if (alt === undefined) continue;
      const run2 = playRun(run1, alt);
      expect(run2.status, p.id).not.toBe('failed');
      found = true;
      break;
    }
    expect(found).toBe(true);
  });
});

describe('resposta do oponente (SPEC-010 I6)', () => {
  it('legal, determinística e a que mais resiste', () => {
    const p = first(3);
    const start = startRun(p);
    const firstMove = lineOf(p)[0] as Move;
    const afterMine = applyMove(start.state, firstMove);
    const a = playRun(start, firstMove);
    const b = playRun(start, firstMove);
    expect(a.lastMove).toEqual(b.lastMove);
    const defense = a.lastMove as Move;
    expect(isLegalMove(afterMine, defense)).toBe(true);
    expect(defense).toEqual(bestDefense(afterMine, 2, newBudget(NODES)));
    const resist = (m: Move) => minimalWin(applyMove(afterMine, m), 2, newBudget(NODES)) ?? 99;
    const best = Math.max(...legalMoves(afterMine).map(resist));
    expect(resist(defense)).toBe(best);
  });

  it('orçamento esgotado: só o lance da linha gravada vale', () => {
    const p = first(2);
    const run = startRun(p);
    const line = lineOf(p);
    expect(playRun(run, line[0] as Move, 1).status).not.toBe('failed');
    const otherLegal = legalMoves(run.state).find((m) => toDan(m) !== toDan(line[0] as Move)) as Move;
    expect(playRun(run, otherLegal, 1).status).toBe('failed');
  });
});

describe('solução como replay (SPEC-010 I9, parte pura)', () => {
  it('registro parte da FEN e o replay termina com a vitória do atacante', () => {
    const p = first(3);
    const record = solutionRecord(p, { x: 'X', o: 'O' });
    const replay = buildReplay(record);
    expect(replay.ok).toBe(true);
    if (!replay.ok) return;
    const start = parseFen(p.fen);
    expect(start.ok && replay.value.frames[0]?.state.moveCount).toBe(start.ok ? start.value.moveCount : -1);
    expect(replay.value.frames).toHaveLength(lineOf(p).length + 1);
    expect(replay.value.ending?.winner).toBe(start.ok ? start.value.player : null);
  });
});

/**
 * Puzzles táticos (SPEC-010 · ADR-012): solver exato, partida do puzzle, mineração,
 * pacote gerado e desafio do dia. Puro (sem timer, rede ou DOM).
 */

export { BudgetExceeded, attackerWins, defenderLoses, minimalWin, moveWins, newBudget, orderedMoves, winningMoves } from './solver';
export type { SolverBudget } from './solver';
export { PUZZLE_RUN_CONFIG, bestDefense, lineOf, mainLine, playRun, solutionRecord, startRun } from './run';
export { DAILY_LEVEL_BY_WEEKDAY, dailyPuzzle, dayKey, puzzlesOfLevel } from './daily';
export { PUZZLE_PACK } from './pack';

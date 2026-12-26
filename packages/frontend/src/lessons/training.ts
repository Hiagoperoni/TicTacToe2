/**
 * Treino da regra mais importante (SPEC-026 §2.5): a casa em que se joga escolhe o quadrante
 * do outro. Quatro rodadas no tabuleiro de verdade; aqui, só o roteiro, sem tela.
 */

import { applyMove, isLegalMove, stateFromBoards, type GameState, type Move } from '@ttt/shared/domain';

/** `aim`, `back`, `quiz` e `avoid` esperam uma jogada; os outros, o botão. */
export type TrainingStep = 'aim' | 'sent' | 'back' | 'again' | 'quiz' | 'right' | 'avoid' | 'done';

export interface Training {
  readonly step: TrainingStep;
  readonly game: GameState;
  /** Última peça posta. */
  readonly last: Move | null;
  /** Tentativa errada: não vira peça, só mostra para onde mandaria. */
  readonly wrong: Move | null;
}

export const ROUNDS = 4;
const ROUND: Readonly<Record<TrainingStep, number>> = { aim: 1, sent: 1, back: 2, again: 2, quiz: 3, right: 3, avoid: 4, done: 4 };
export const roundOf = (step: TrainingStep): number => ROUND[step];

/** A casa pedida na primeira rodada, a resposta do inimigo e as metas das outras duas. */
export const FIRST: Move = { board: 4, cell: 2 };
export const REPLY: Move = { board: 2, cell: 3 };
export const GOAL = 4;
export const DANGER = 6;

type Boards = Readonly<Record<number, number>>;
const position = (x: Boards, o: Boards, activeBoard: number): GameState => {
  const fill = (b: Boards) => Array.from({ length: 9 }, (_, i) => b[i] ?? 0);
  return stateFromBoards({ x: fill(x), o: fill(o), activeBoard, player: 1 });
};
const at = (step: TrainingStep, game: GameState, last: Move | null = null): Training => ({ step, game, last, wrong: null });

export const startTraining = (): Training => at('aim', position({}, {}, FIRST.board));

export const waitsMove = (step: TrainingStep): boolean => step === 'aim' || step === 'back' || step === 'quiz' || step === 'avoid';

export function playTraining(now: Training, move: Move): Training {
  if (!waitsMove(now.step) || !isLegalMove(now.game, move)) return now;
  const done = (step: TrainingStep) => at(step, applyMove(now.game, move), move);
  switch (now.step) {
    case 'aim': return move.cell === FIRST.cell ? done('sent') : now;
    case 'back': return done('again');
    case 'quiz': return move.cell === GOAL ? done('right') : { ...now, wrong: move };
    default: return move.cell !== DANGER ? done('done') : { ...now, wrong: move };
  }
}

/** O botão "Próximo": a vez do inimigo ou a rodada seguinte. */
export function nextTraining(now: Training): Training {
  switch (now.step) {
    case 'sent': return at('back', applyMove(now.game, REPLY), REPLY);
    // Em toda posição, a última peça O está na casa que manda para o quadrante aceso: é a regra que se ensina.
    case 'again': return at('quiz', position({ 5: 0b010000000 }, { 7: 0b000000001 }, 0));
    // O inimigo tem duas em linha no quadrante de baixo, à esquerda.
    case 'right': return at('avoid', position({ 2: 0b000000001, 6: 0b010000000 }, { [DANGER]: 0b000000011, 7: 0b000000100 }, 2));
    default: return now;
  }
}

/** De onde sai a seta agora; ela sempre termina no quadrante de mesma posição. */
export const routeOf = (now: Training): Move | null => now.wrong ?? now.last;

import type { TechniqueId, VersusAction, VersusState } from '@ttt/shared/contracts';
import { createRng } from '@ttt/shared/ai/rng';
import { legalMoves, stateFromBoards, type Player } from '@ttt/shared/domain';
import { legalUses, versusEngine } from '@ttt/shared/versus';

const mask = (cells: string, side: 'x' | 'o') => [...cells].reduce((m, c, i) => (c === side ? m | (1 << i) : m), 0);

/** Posição montada, com esta mão pronta e longe das ofertas. */
export function position(boards: Readonly<Record<number, string>>, hand: readonly TechniqueId[], player: Player = 1, activeBoard: number | null = null, theirs: readonly TechniqueId[] = []): VersusState {
  const side = (s: 'x' | 'o') => Array.from({ length: 9 }, (_, b) => mask(boards[b] ?? '', s));
  const ready = (ids: readonly TechniqueId[]) => ids.map((id) => ({ id, readyAt: 1 }));
  const other: Player = player === 1 ? 2 : 1;
  return { ...versusEngine.start(1), game: stateFromBoards({ x: side('x'), o: side('o'), activeBoard, player }), turns: { 1: 50, 2: 50 }, hands: { 1: [], 2: [], [player]: ready(hand), [other]: ready(theirs) } as VersusState['hands'] };
}

/** Partida ao acaso, que gasta os poderes sempre que o dado manda. */
export function randomGame(seed: number, eager = 0.4): readonly VersusAction[] {
  const rng = createRng(seed * 31 + 5);
  const actions: VersusAction[] = [];
  let s = versusEngine.start(seed);
  const act = (a: VersusAction) => { actions.push(a); s = versusEngine.apply(s, a); };
  while (s.game.status === 'in_progress') {
    if (s.offer !== null) act({ kind: 'choose', option: rng.nextInt(4) as 0 });
    const uses = rng.next() < eager ? legalUses(s) : [];
    if (uses.length > 0) {
      // Rasgo e Bombinha primeiro: são os que alongam a partida.
      const longer = uses.filter((u) => u.id === 'tear' || u.id === 'bomb');
      const from = longer.length > 0 ? longer : uses;
      act({ kind: 'use', use: from[rng.nextInt(from.length)]! });
      if (s.game.status !== 'in_progress') break;
    }
    const moves = legalMoves(s.game);
    act({ kind: 'move', move: moves[rng.nextInt(moves.length)]! });
  }
  return actions;
}

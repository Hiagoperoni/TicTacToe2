import { vi } from 'vitest';
import { BATTLE_CONFIG, battleEngine, simpleLoadout } from '@ttt/shared/battle';
import type { AiPort, AiResponse, BattleEngine, BattleState, RelicId } from '@ttt/shared/contracts';
import { stateFromBoards, type Move } from '@ttt/shared/domain';

export const RELICS: readonly RelicId[] = ['esquadro', 'cantoneira', 'brasa'];
/** As três relíquias no nível 1 e um uso de cada técnica. */
export const LOADOUT = simpleLoadout(RELICS);
export const TOP = 0b111;
export const PAIR = 0b011;

type Boards = Readonly<Record<number, number>>;
const fill = (b: Boards) => Array.from({ length: 9 }, (_, i) => b[i] ?? 0);

/** Motor real que começa numa posição montada. */
export function engineAt(x: Boards, o: Boards, active: number | null, patch: Partial<BattleState> = {}): BattleEngine {
  const game = stateFromBoards({ x: fill(x), o: fill(o), activeBoard: active, player: 1 });
  return { ...battleEngine, start: (loadout, seed, config = BATTLE_CONFIG, purse = 0) => ({ ...battleEngine.start(loadout, seed, config, purse), game, ...patch }) };
}

/** IA controlada pelo teste: responde só quando `reply` é chamado. */
export function manualAi() {
  const waiting: { resolve: (r: AiResponse) => void; reject: (e: Error) => void }[] = [];
  const request = vi.fn<AiPort['request']>(() => new Promise((resolve, reject) => waiting.push({ resolve, reject })));
  const ai: AiPort = { request };
  return {
    ai,
    request,
    reply: (move: Move | null) => waiting.shift()!.resolve({ id: 0, move, iterations: 1, elapsedMs: 0 }),
    fail: () => waiting.shift()!.reject(new Error('worker caiu')),
  };
}

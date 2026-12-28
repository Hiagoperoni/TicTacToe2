/** Luta em andamento (SPEC-030 §2.9): só as ações. Fechar o jogo no meio não perde nem desfaz nada. */

import type { BattleAction, RunState } from '@ttt/shared/contracts';
import { act, battleEngine } from '@ttt/shared/battle';
import { runEngine } from '@ttt/shared/run';
import { deviceStorage } from '../platform/device-storage';

const KEY = 'ttt2:battle:v1';

export function loadBattle(seed: number): readonly BattleAction[] {
  try {
    const saved: unknown = JSON.parse(deviceStorage.getItem(KEY) ?? 'null');
    // As ações em si são conferidas ao refazer a luta: uma ilegal descarta tudo.
    return typeof saved === 'object' && saved !== null && 'seed' in saved && saved.seed === seed && 'actions' in saved && Array.isArray(saved.actions) ? (saved.actions as BattleAction[]) : [];
  } catch {
    return [];
  }
}

/** Vida que o mapa mostra: com luta em curso, a de dentro dela. */
export function lifeNow(run: RunState): { readonly life: number; readonly gold: number } {
  const { life, gold } = run;
  if (run.stage !== 'fight') return { life, gold };
  const seed = runEngine.battleSeed(run);
  try {
    const start = battleEngine.start(run.loadout, seed, runEngine.battleConfig(run), run.gold);
    const now = loadBattle(seed).reduce(act, start);
    return { life: Math.min(life, now.playerLife), gold: Math.min(gold, now.purse) };
  } catch {
    return { life, gold };
  }
}

export function saveBattle(seed: number, actions: readonly BattleAction[]): void {
  try {
    deviceStorage.setItem(KEY, JSON.stringify({ seed, actions }));
  } catch {
    // Sem armazenamento: a luta recomeça se a página fechar.
  }
}

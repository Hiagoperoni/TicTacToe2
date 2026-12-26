/** Qual pose mostrar (SPEC-017 §2.5): reforça o que o texto da luta já diz. */

import type { BattleEvent, BattleState } from '@ttt/shared/contracts';
import type { EnemyPose, HeroPose } from './types';

export interface Moment {
  readonly battle: BattleState;
  /** Eventos da última ação de cada lado. */
  readonly mine: readonly BattleEvent[];
  readonly boss: readonly BattleEvent[];
  /** A conta de um golpe está tocando. */
  readonly scoring: boolean;
}

const has = (events: readonly BattleEvent[], type: BattleEvent['type']): boolean => events.some((e) => e.type === type);

export function heroPose({ battle, mine, boss, scoring }: Moment): HeroPose {
  if (scoring || battle.status === 'won') return 'happy';
  if (battle.status === 'lost' || has(boss, 'playerHit')) return 'hurt';
  const mineLast = battle.events === mine;
  if (mineLast && has(mine, 'bossHit')) return 'happy';
  if (has(battle.events, 'velha')) return 'clever';
  const { strike } = battle.config.phases[battle.boardNumber - 1]!;
  if (battle.rushing || (strike !== 'none' && battle.strikeIn === 1)) return 'alert';
  return has(mine, 'bossHit') ? 'happy' : 'calm';
}

export function enemyPose({ battle, mine, scoring }: Moment, landed: boolean): EnemyPose {
  if (scoring) return landed ? 'hit' : 'idle';
  return battle.status === 'won' || (battle.events === mine && has(mine, 'bossHit')) ? 'hit' : 'idle';
}

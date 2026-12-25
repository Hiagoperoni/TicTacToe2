/** Quanto a casa apontada vai doer (SPEC-030 §2.9), pela conta do próprio motor: planejar deixa de ser chute. */

import type { BattleEngine, BattleState, ScoredHit } from '@ttt/shared/contracts';
import { isLegalMove, type Move } from '@ttt/shared/domain';
import { useT } from '../i18n/use-i18n';
import { hitsIn } from './sequence';

export function forecastOf(engine: BattleEngine, battle: BattleState, move: Move | null): readonly ScoredHit[] {
  if (move === null || battle.status !== 'fighting' || battle.game.player !== 1 || !isLegalMove(battle.game, move)) return [];
  return hitsIn(engine.playMove(battle, move).events);
}

export function Forecast({ hits, life }: { readonly hits: readonly ScoredHit[]; readonly life: number }) {
  const t = useT();
  if (hits.length === 0) return null;
  const total = hits.reduce((n, h) => n + h.damage, 0);
  const last = hits.length === 1 ? hits[0]!.steps[hits[0]!.steps.length - 1]! : null;
  return (
    <p className="forecast" data-testid="forecast" data-lethal={total >= life ? 'true' : undefined} role="status">
      {last === null ? null : <bdi dir="ltr">{last.force}×{last.mult} = </bdi>}
      <strong>{t('battle.damage', { n: total })}</strong>
    </p>
  );
}

/** Quanto a casa apontada vai doer (SPEC-030 §2.9), pela conta do próprio motor: planejar deixa de ser chute. */

import type { BattleEngine, BattleState, ScoredHit } from '@ttt/shared/contracts';
import { isLegalMove, type Move } from '@ttt/shared/domain';
import { useT } from '../i18n/use-i18n';
import { closingMove } from '../lessons/lessons';
import { hitsIn } from './sequence';

export interface Outlook {
  readonly hits: readonly ScoredHit[];
  /** O golpe vence a luta: o chefe que ainda vai virar a página se segura, por maior que seja a conta. */
  readonly lethal: boolean;
  /** Vida que o inimigo pode tirar na resposta, fechando um quadrante (SPEC-036 Q1). */
  readonly risk: number;
}

/** A resposta que fecha um quadrante, pela conta do motor. Peças escondidas não entregam nada. */
function riskOf(engine: BattleEngine, after: BattleState): number {
  if (after.status !== 'fighting' || after.game.player !== 2) return 0;
  const reply = closingMove(after.game, 'o', after.blank?.board ?? null);
  return reply === null ? 0 : Math.max(0, after.playerLife - engine.bossMove(after, reply).playerLife);
}

export function forecastOf(engine: BattleEngine, battle: BattleState, move: Move | null): Outlook {
  if (move === null || battle.status !== 'fighting' || battle.game.player !== 1 || !isLegalMove(battle.game, move)) return { hits: [], lethal: false, risk: 0 };
  const after = engine.playMove(battle, move);
  return { hits: hitsIn(after.events), lethal: after.status === 'won', risk: after.boardNumber === battle.boardNumber ? riskOf(engine, after) : 0 };
}

export function Forecast({ hits, lethal, risk }: Outlook) {
  const t = useT();
  if (hits.length === 0 && risk === 0) return null;
  const total = hits.reduce((n, h) => n + h.damage, 0);
  const last = hits.length === 1 ? hits[0]!.steps[hits[0]!.steps.length - 1]! : null;
  return (
    <p className="forecast" data-testid="forecast" data-lethal={lethal ? 'true' : undefined} role="status">
      {hits.length === 0 ? null : (
        <span>
          {last === null ? null : <bdi dir="ltr">{last.force}×{last.mult} = </bdi>}
          <strong>{t('battle.damage', { n: total })}</strong>
        </span>
      )}
      {risk === 0 ? null : <span className="forecast__risk" data-testid="forecast-risk">{t('battle.risk', { n: risk })}</span>}
    </p>
  );
}

/** Quanto a casa apontada vai doer (SPEC-030 §2.9), pela conta do próprio motor: planejar deixa de ser chute. */

import type { BattleEngine, BattleState, ScoredHit } from '@ttt/shared/contracts';
import { isLegalMove, legalMoves, WIN_LINES, type Move } from '@ttt/shared/domain';
import { useT } from '../i18n/use-i18n';
import { hitsIn } from './sequence';

export interface Outlook {
  readonly hits: readonly ScoredHit[];
  /** O golpe vence a luta: o chefe que ainda vai virar a página se segura, por maior que seja a conta. */
  readonly lethal: boolean;
  /** Vida que o inimigo pode tirar na resposta, fechando um quadrante (SPEC-036 Q1). */
  readonly risk: number;
  /** Essa resposta pode acabar com a sua vida (SPEC-036 §9). */
  readonly fatal: boolean;
  /** Quanto ele perderia de fato, quando vai se segurar; `null` = o golpe entra inteiro. */
  readonly held: number | null;
}

const closes = (own: number, cell: number): boolean => WIN_LINES.some((line) => line.includes(cell) && line.every((c) => c === cell || (own & (1 << c)) !== 0));

/**
 * A pior resposta que fecha um quadrante, pela conta do motor: há fechamento que tira 1 e outro que
 * completa a linha e tira tudo. Se o chefe vai jogar duas vezes, conta a pior dupla. Peças escondidas
 * não entregam nada.
 */
function riskOf(engine: BattleEngine, after: BattleState): number {
  if (after.status !== 'fighting' || after.game.player !== 2) return 0;
  const twice = !after.rushing && after.strikeIn <= 1 && after.config.phases[after.boardNumber - 1]!.strike === 'rush';
  let worst = 0;
  for (const reply of legalMoves(after.game)) {
    if (reply.board === after.blank?.board) continue;
    if (!twice && !closes(after.game.o[reply.board]!, reply.cell)) continue;
    const next = engine.bossMove(after, reply);
    const second = next.rushing && next.boardNumber === after.boardNumber ? riskOf(engine, next) : 0;
    worst = Math.max(worst, after.playerLife - next.playerLife + second);
  }
  return worst;
}

export const NO_OUTLOOK: Outlook = { hits: [], lethal: false, risk: 0, fatal: false, held: null };

export function forecastOf(engine: BattleEngine, battle: BattleState, move: Move | null): Outlook {
  if (move === null || battle.status !== 'fighting' || battle.game.player !== 1 || !isLegalMove(battle.game, move)) return NO_OUTLOOK;
  const after = engine.playMove(battle, move);
  const taken = after.events.reduce((n, e) => (e.type === 'bossHit' ? n + e.taken : n), 0);
  const held = after.events.some((e) => e.type === 'secondPage') && after.status !== 'won' ? taken : null;
  const risk = after.boardNumber === battle.boardNumber ? riskOf(engine, after) : 0;
  return { held, hits: hitsIn(after.events), lethal: after.status === 'won', risk, fatal: risk > 0 && risk >= after.playerLife };
}

export function Forecast({ hits, lethal, risk, fatal, held }: Outlook) {
  const t = useT();
  const total = hits.reduce((n, h) => n + h.damage, 0);
  const last = hits.length === 1 ? hits[0]!.steps[hits[0]!.steps.length - 1]! : null;
  return (
    // A região existe antes do texto: só assim o leitor de tela conta quando ele muda.
    <div role="status" data-testid="forecast-live">
      {hits.length === 0 && risk === 0 ? null : (
    <p className="forecast" data-testid="forecast" data-lethal={lethal ? 'true' : undefined}>
      {hits.length === 0 ? null : (
        <span>
          {last === null ? null : <bdi dir="ltr">{last.force}×{last.mult} = </bdi>}
          <strong>{t('battle.damage', { n: total })}</strong>
          {held === null || held >= total ? null : <small data-testid="forecast-held"> · {t('battle.held', { n: held })}</small>}
        </span>
      )}
      {risk === 0 ? null : <span className="forecast__risk" data-testid="forecast-risk" data-fatal={fatal ? 'true' : undefined}>{fatal ? t('battle.riskFatal') : t('battle.risk', { n: risk })}</span>}
    </p>
      )}
    </div>
  );
}

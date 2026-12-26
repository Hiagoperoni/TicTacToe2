/** De onde veio o ouro da luta vencida, e quanto há agora (SPEC-015 I10). */

import type { EnemyId, RunState } from '@ttt/shared/contracts';
import { ENEMIES } from '@ttt/shared/run';
import { useT } from '../i18n/use-i18n';
import { Gold } from './Gold';

export interface IncomeListProps {
  /** Depois do acerto. */
  readonly settled: RunState;
  readonly enemy: EnemyId;
}

export function IncomeList({ settled, enemy }: IncomeListProps) {
  const t = useT();
  const income = settled.lastIncome;
  if (income === null) return null;
  // O que sobrou da luta, depois do que o Agiota levou.
  const kept = settled.gold - income.prize - income.flawless - income.interest - income.items;
  const doubled = (ENEMIES[enemy].interestFactor ?? 1) > 1;
  const rows = [[t('reward.prize'), income.prize], ...(income.flawless > 0 ? [[t('reward.flawless'), income.flawless] as const] : []), ...(income.interest > 0 ? [[t(doubled ? 'reward.interestDouble' : 'reward.interest', { n: kept }), income.interest] as const] : []), ...(income.items > 0 ? [[t('reward.items'), income.items] as const] : [])] as const;
  return (
    <dl>
      {rows.map(([label, value], i) => (
        <div key={label} className={value === 0 ? 'reward__row reward__row--zero' : 'reward__row'} style={{ animationDelay: `${i * 160}ms` }}>
          <dt>{label}</dt>
          <dd dir="ltr">+{value}</dd>
        </div>
      ))}
      <div className="reward__row reward__total" style={{ animationDelay: `${rows.length * 160}ms` }}>
        <dt>{t('reward.total')}</dt>
        <dd><Gold value={settled.gold} testId="reward-total" /></dd>
      </div>
    </dl>
  );
}

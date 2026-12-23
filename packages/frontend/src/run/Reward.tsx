/** Renda da luta vencida (SPEC-015 I10): de onde veio cada moeda e a página lida. */

import type { Progress, RunState } from '@ttt/shared/contracts';
import { ENEMIES, runEngine } from '@ttt/shared/run';
import { useT } from '../i18n/use-i18n';
import { Line } from '../story/Line';
import type { Gains } from './gains';
import { Gold } from './Gold';
import { PagesRead } from './PagesRead';

export interface RewardProps {
  /** Depois do acerto, com a loja já aberta. */
  readonly settled: RunState;
  readonly progress: Progress;
  readonly gains: Gains;
  readonly onShop: () => void;
}

export function Reward({ settled, progress, gains, onShop }: RewardProps) {
  const t = useT();
  const enemy = runEngine.enemy(settled);
  const income = settled.lastIncome!;
  // O que sobrou da luta, depois do que o Agiota levou.
  const kept = settled.gold - income.prize - income.flawless - income.interest - income.items;
  const doubled = (ENEMIES[enemy].interestFactor ?? 1) > 1;
  const rows = [[t('reward.prize'), income.prize], [t('reward.flawless'), income.flawless], [t(doubled ? 'reward.interestDouble' : 'reward.interest', { n: kept }), income.interest], ...(income.items > 0 ? [[t('reward.items'), income.items] as const] : [])] as const;
  return (
    <div className="reward" data-testid="reward">
      <Line text={t(`story.after.${enemy}`)} />
      <h3>{t('reward.title')}</h3>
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
      <PagesRead progress={progress} gains={gains} />
      <button type="button" className="primary-btn" data-testid="to-shop" autoFocus onClick={onShop}>{t('reward.go')}</button>
    </div>
  );
}

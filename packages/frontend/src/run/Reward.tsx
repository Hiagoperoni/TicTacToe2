/** Renda da luta vencida (SPEC-015 I10): de onde veio cada moeda e a página lida. */

import type { Progress, RunState } from '@ttt/shared/contracts';
import { ENEMIES, nodeOf } from '@ttt/shared/run';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { Line } from '../story/Line';
import type { Gains } from './gains';
import { Gold } from './Gold';
import { PagesRead } from './PagesRead';

export interface RewardProps {
  /** A run como estava na luta: diz quem foi vencido. */
  readonly fought: RunState;
  /** Depois do acerto, de volta ao mapa. */
  readonly settled: RunState;
  readonly progress: Progress;
  readonly gains: Gains;
  readonly onMap: () => void;
}

export function Reward({ fought, settled, progress, gains, onMap }: RewardProps) {
  const t = useT();
  const node = nodeOf(fought);
  if (node?.kind !== 'fight') return null;
  const { enemy, rank } = node;
  const income = settled.lastIncome!;
  // O que sobrou da luta, depois do que o Agiota levou.
  const kept = settled.gold - income.prize - income.flawless - income.interest - income.items;
  const doubled = (ENEMIES[enemy].interestFactor ?? 1) > 1;
  const rows = [[t('reward.prize'), income.prize], [t('reward.flawless'), income.flawless], ...(rank === 'boss' ? [[t(doubled ? 'reward.interestDouble' : 'reward.interest', { n: kept }), income.interest] as const] : []), ...(income.items > 0 ? [[t('reward.items'), income.items] as const] : [])] as const;
  return (
    <div className="reward" data-testid="reward">
      <Line text={t(`story.after.${rank === 'boss' ? enemy : rank}`)} />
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
      {settled.supplies.map((id) => (
        <p key={id} className="reward__loot" data-testid="loot"><ItemIcon id={id} /> {t('reward.loot', { item: t(`supply.${id}.name`) })}</p>
      ))}
      <PagesRead progress={progress} gains={gains} />
      <button type="button" className="primary-btn" data-testid="to-map" autoFocus onClick={onMap}>{t('reward.go')}</button>
    </div>
  );
}

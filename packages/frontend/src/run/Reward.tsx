/** Renda da luta vencida (SPEC-015 I10): de onde veio cada moeda e a página lida. */

import type { Progress, RunState } from '@ttt/shared/contracts';
import { nodeOf } from '@ttt/shared/run';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { FOE_SPRITES } from '../characters/blots';
import { Memory } from '../story/Memory';
import { Talk } from '../story/Talk';
import { taleSeed, victoryTalk } from '../story/lines';
import type { Gains } from './gains';
import { IncomeList } from './IncomeList';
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
  return (
    <div className="reward" data-testid="reward">
      <Talk lines={victoryTalk(t, enemy, rank, taleSeed(fought, 'after'))} sprite={FOE_SPRITES[rank][enemy]} pose="hit" />
      {gains.memory === null ? null : <Memory enemy={gains.memory} fresh />}
      <h3>{t('reward.title')}</h3>
      <IncomeList settled={settled} enemy={enemy} />
      {settled.supplies.map((id) => (
        <p key={id} className="reward__loot" data-testid="loot"><ItemIcon id={id} /> {t('reward.loot', { item: t(`supply.${id}.name`) })}</p>
      ))}
      <PagesRead progress={progress} gains={gains} />
      <button type="button" className="primary-btn" data-testid="to-map" autoFocus onClick={onMap}>{t('reward.go')}</button>
    </div>
  );
}

/** Fim da luta (SPEC-015 I10): de onde veio cada moeda, ou o fim da run. */

import { FIGHT_COUNT, type RunState } from '@ttt/shared/contracts';
import { useT } from '../i18n/use-i18n';
import { Gold } from './Gold';

export interface RewardProps {
  /** Antes do acerto: o ouro guardado que rendeu juros. */
  readonly run: RunState;
  readonly settled: RunState;
  readonly onShop: () => void;
  readonly onNewRun: () => void;
  readonly onHome: () => void;
}

export function Reward({ run, settled, onShop, onNewRun, onHome }: RewardProps) {
  const t = useT();
  const income = settled.lastIncome;
  if (settled.stage === 'shop' && income !== null) {
    const rows = [[t('reward.prize'), income.prize], [t('reward.flawless'), income.flawless], [t('reward.interest', { n: run.gold }), income.interest]] as const;
    return (
      <div className="reward" data-testid="reward">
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
        <button type="button" className="primary-btn" data-testid="to-shop" autoFocus onClick={onShop}>{t('reward.go')}</button>
      </div>
    );
  }
  const won = settled.stage === 'won';
  return (
    <div className="reward" data-testid={won ? 'run-won' : 'run-lost'}>
      <p>{won ? t('run.won') : t('run.lost', { fight: run.fight, total: FIGHT_COUNT })}</p>
      <div className="modal-card__actions">
        <button type="button" className="secondary-btn" data-testid="run-home" onClick={onHome}>{t('run.home')}</button>
        <button type="button" className="primary-btn" data-testid="run-again" autoFocus onClick={onNewRun}>{t('run.again')}</button>
      </div>
    </div>
  );
}

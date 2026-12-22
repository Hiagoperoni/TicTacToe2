/** Fim da luta (SPEC-015 I10): de onde veio cada moeda, ou o fim da run. */

import { FIGHT_COUNT, type RunState } from '@ttt/shared/contracts';
import { RUN_COPY as R } from '../copy/run';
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
  const income = settled.lastIncome;
  if (settled.stage === 'shop' && income !== null) {
    const rows = [[R.reward.prize, income.prize], [R.reward.flawless, income.flawless], [R.reward.interest(run.gold), income.interest]] as const;
    return (
      <div className="reward" data-testid="reward">
        <h3>{R.reward.title}</h3>
        <dl>
          {rows.map(([label, value], i) => (
            <div key={label} className={value === 0 ? 'reward__row reward__row--zero' : 'reward__row'} style={{ animationDelay: `${i * 160}ms` }}>
              <dt>{label}</dt>
              <dd>+{value}</dd>
            </div>
          ))}
          <div className="reward__row reward__total" style={{ animationDelay: `${rows.length * 160}ms` }}>
            <dt>{R.reward.total}</dt>
            <dd><Gold value={settled.gold} testId="reward-total" /></dd>
          </div>
        </dl>
        <button type="button" className="primary-btn" data-testid="to-shop" autoFocus onClick={onShop}>{R.reward.go}</button>
      </div>
    );
  }
  const won = settled.stage === 'won';
  return (
    <div className="reward" data-testid={won ? 'run-won' : 'run-lost'}>
      <p>{won ? R.won.text : R.lost.text(run.fight, FIGHT_COUNT)}</p>
      <div className="modal-card__actions">
        <button type="button" className="secondary-btn" data-testid="run-home" onClick={onHome}>{R.home}</button>
        <button type="button" className="primary-btn" data-testid="run-again" autoFocus onClick={onNewRun}>{won ? R.won.again : R.lost.again}</button>
      </div>
    </div>
  );
}

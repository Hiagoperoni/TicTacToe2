/** Fim da campanha ou das páginas em branco (SPEC-018 I7): o que valeu e o próximo passo. */

import { STAGE_COUNT, type EnemyId, type FoeRank, type Ink, type Progress, type RunState } from '@ttt/shared/contracts';
import { pageOf } from '@ttt/shared/run';
import { useT } from '../i18n/use-i18n';
import { FOE_SPRITES } from '../characters/blots';
import { Memory } from '../story/Memory';
import { Talk } from '../story/Talk';
import { defeatTalk, victoryTalk } from '../story/lines';
import { runGains } from './gains';
import { IncomeList } from './IncomeList';
import { PagesRead } from './PagesRead';

export interface RunEndProps {
  /** Run já acertada: `turn` (venceu a campanha) ou `lost`. */
  readonly settled: RunState;
  readonly progress: Progress;
  /** Quem estava do outro lado na última luta. */
  readonly foe: { readonly enemy: EnemyId; readonly rank: FoeRank };
  /** Memória entregue por esta vitória. */
  readonly memory: EnemyId | null;
  /** Tinta aberta por esta vitória. */
  readonly ink: Ink | null;
  /** As falas da queda já vieram antes do final. */
  readonly told?: boolean;
  readonly onTurn: () => void;
  readonly onNewRun: () => void;
  readonly onHome: () => void;
}

export function RunEnd({ settled, progress, foe: { enemy, rank }, memory, ink, told = false, onTurn, onNewRun, onHome }: RunEndProps) {
  const t = useT();
  const won = settled.stage === 'turn';
  const page = pageOf(settled);
  /** Caiu até a terceira luta: não vale drama. */
  const early = page === 0 && settled.place.stage === 0 && settled.place.trail.length <= 3;
  const best = progress.notebooks[settled.notebook]?.bestPage ?? 0;
  return (
    <div className="reward" data-testid={won ? 'run-won' : 'run-lost'}>
      {told ? null : <Talk lines={won ? victoryTalk(t, enemy, rank, settled.seed) : defeatTalk(t, enemy, rank, settled.seed, early)} sprite={FOE_SPRITES[rank][enemy]} pose={won ? 'hit' : 'idle'} />}
      {memory === null ? null : <Memory enemy={memory} fresh />}
      <p>{won ? <strong>{t('run.won')}</strong> : page > 0 ? t('run.lostPage', { n: page - 1 }) : t('run.lost', { stage: settled.place.stage + 1, total: STAGE_COUNT })}</p>
      {won ? <IncomeList settled={settled} enemy={enemy} /> : null}
      {best > 0 && page > 0 ? <p>{t('notebook.best', { n: best })}</p> : null}
      {/* Nas páginas em branco, o prêmio já apareceu na vitória: aqui só o total. */}
      <PagesRead progress={progress} gains={!won && page > 0 ? undefined : runGains(progress, settled, ink)} />
      {won ? <p>{t('run.turnText')}</p> : null}
      <div className="modal-card__actions">
        {won ? (
          <>
            <button type="button" className="secondary-btn" data-testid="run-finish" onClick={onNewRun}>{t('run.finish')}</button>
            <button type="button" className="primary-btn" data-testid="run-turn" autoFocus onClick={onTurn}>{t('run.turn')}</button>
          </>
        ) : (
          <>
            <button type="button" className="secondary-btn" data-testid="run-home" onClick={onHome}>{t('run.home')}</button>
            <button type="button" className="primary-btn" data-testid="run-again" autoFocus onClick={onNewRun}>{t('run.again')}</button>
          </>
        )}
      </div>
    </div>
  );
}

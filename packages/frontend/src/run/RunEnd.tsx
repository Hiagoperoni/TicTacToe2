/** Fim da campanha ou das páginas em branco (SPEC-018 I7): o que valeu e o próximo passo. */

import { STAGE_COUNT, type Ink, type Progress, type RunState } from '@ttt/shared/contracts';
import { pageOf, runEngine } from '@ttt/shared/run';
import { useT } from '../i18n/use-i18n';
import { Line } from '../story/Line';
import { runGains } from './gains';
import { PagesRead } from './PagesRead';

export interface RunEndProps {
  /** Run já acertada: `turn` (venceu a campanha) ou `lost`. */
  readonly settled: RunState;
  readonly progress: Progress;
  /** Tinta aberta por esta vitória. */
  readonly ink: Ink | null;
  readonly onTurn: () => void;
  readonly onNewRun: () => void;
  readonly onHome: () => void;
}

export function RunEnd({ settled, progress, ink, onTurn, onNewRun, onHome }: RunEndProps) {
  const t = useT();
  const won = settled.stage === 'turn';
  const page = pageOf(settled);
  const best = progress.notebooks[settled.notebook]?.bestPage ?? 0;
  return (
    <div className="reward" data-testid={won ? 'run-won' : 'run-lost'}>
      <Line text={won ? t(`story.after.${runEngine.enemy(settled)}`) : t('story.lost')} />
      <p>{won ? <strong>{t('run.won')}</strong> : page > 0 ? t('run.lostPage', { n: page - 1 }) : t('run.lost', { stage: settled.place.stage + 1, total: STAGE_COUNT })}</p>
      {best > 0 && page > 0 ? <p>{t('notebook.best', { n: best })}</p> : null}
      <PagesRead progress={progress} gains={runGains(progress, settled, ink)} />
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

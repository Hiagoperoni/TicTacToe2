/** Fim da campanha ou das páginas em branco (SPEC-018 I7): o que valeu e o próximo passo. */

import { useState } from 'react';
import { SHEET_IDS, STAGE_COUNT, TECHNIQUE_IDS, type EnemyId, type FoeRank, type Ink, type Progress, type RunState } from '@ttt/shared/contracts';
import { pageOf } from '@ttt/shared/run';
import { useFreshTap } from '../a11y/use-fresh-tap';
import { useT } from '../i18n/use-i18n';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { FOE_SPRITES } from '../characters/blots';
import { relicName, sheetName } from '../i18n/names';
import { ItemIcon } from '../items/ItemIcon';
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
  /** Volta à escolha de caderno e tinta. */
  readonly onNewRun: () => void;
  /** Recomeça com o mesmo caderno e a mesma tinta. */
  readonly onAgain: () => void;
  readonly onHome: () => void;
}

export function RunEnd({ settled, progress, foe: { enemy, rank }, memory, ink, told = false, onTurn, onNewRun, onAgain, onHome }: RunEndProps) {
  const t = useT();
  const won = settled.stage === 'turn';
  /** Vitória em duas páginas: primeiro a história, depois a conta e o que se abriu. */
  const [prizes, setPrizes] = useState(false);
  /** Os botões da segunda página nascem perto de "Continuar": um toque duplo decidiria a história. */
  const fresh = useFreshTap(prizes ? 'prizes' : 'tale');
  const tale = !won || !prizes;
  const count = !won || prizes;
  const page = pageOf(settled);
  /** Caiu até a terceira luta: não vale drama. */
  const early = page === 0 && settled.place.stage === 0 && settled.place.trail.length <= 3;
  const { relics } = settled.loadout;
  const techniques = TECHNIQUE_IDS.filter((id) => settled.loadout.techniques[id].uses > 0);
  const sheets = SHEET_IDS.filter((id) => settled.sheets[id] > 0);
  const best = progress.notebooks[settled.notebook]?.bestPage ?? 0;
  return (
    <div className="reward" data-testid={won ? 'run-won' : 'run-lost'}>
      {won && tale ? (
        <div className="run-end__glory" data-testid="run-glory">
          <PixelSprite sprite={HERO} pose="happy" className="run-end__hero" />
          <strong>{t('run.won')}</strong>
        </div>
      ) : null}
      {told || !tale ? null : <Talk lines={won ? victoryTalk(t, enemy, rank, settled.seed) : defeatTalk(t, enemy, rank, settled.seed, early)} sprite={FOE_SPRITES[rank][enemy]} pose={won ? 'hit' : 'idle'} />}
      {memory === null || !tale ? null : <Memory enemy={memory} fresh />}
      {won ? null : <p>{page > 0 ? t('run.lostPage', { n: page - 1 }) : t('run.lost', { stage: settled.place.stage + 1, total: STAGE_COUNT })}</p>}
      {won && count ? <IncomeList settled={settled} enemy={enemy} /> : null}
      {best > 0 && page > 0 ? <p>{t('notebook.best', { n: best })}</p> : null}
      {/* Nas páginas em branco, o prêmio já apareceu na vitória: aqui só o total. */}
      {count ? <PagesRead progress={progress} gains={!won && page > 0 ? undefined : runGains(progress, settled, ink)} /> : null}
      {!tale || relics.length + techniques.length + sheets.length === 0 ? null : (
        <section className="run-carried" data-testid="run-carried">
          <h3>{t('shop.mine')}</h3>
          <ul>
            {relics.map((relic) => <li key={relic.id}><ItemIcon id={relic.id} finish={relic.finish} />{relicName(t, relic)}</li>)}
            {techniques.map((id) => <li key={id}><ItemIcon id={id} />{t(`technique.${id}.name`)}</li>)}
            {sheets.map((id) => <li key={id}><ItemIcon id={id} />{sheetName(t, id, settled.sheets[id])}</li>)}
          </ul>
        </section>
      )}
      {won && count ? <p>{t('run.turnText')}</p> : null}
      <div className="modal-card__actions">
        {won && !prizes ? (
          <button type="button" className="primary-btn" data-testid="run-prizes" autoFocus onClick={() => setPrizes(true)}>{t('ranked.continue')}</button>
        ) : won ? (
          <>
            <button type="button" className="secondary-btn" data-testid="run-finish" onClick={(e) => (fresh(e) ? undefined : onNewRun())}>{t('run.finish')}</button>
            <button type="button" className="primary-btn" data-testid="run-turn" autoFocus onClick={(e) => (fresh(e) ? undefined : onTurn())}>{t('run.turn')}</button>
          </>
        ) : (
          <>
            <button type="button" className="secondary-btn" data-testid="run-home" onClick={onHome}>{t('run.home')}</button>
            <button type="button" className="secondary-btn" data-testid="run-change" onClick={onNewRun}>{t('run.change')}</button>
            <button type="button" className="primary-btn" data-testid="run-again" autoFocus onClick={onAgain}>{t('run.again')}</button>
          </>
        )}
      </div>
    </div>
  );
}

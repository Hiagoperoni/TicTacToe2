/** "Como funciona" (SPEC-014 I18): a conta, as suas relíquias e as técnicas. */

import { useState, type CSSProperties } from 'react';
import { SHEET_IDS, type BattleState, type EnemyId, type FoeRank, type HitKind, type SupplyId, type TechniqueId } from '@ttt/shared/contracts';
import { ROW_MULT } from '@ttt/shared/battle';
import { foeAbout, foeName, relicLines, relicName, sheetName, sheetText, supplyText } from '../i18n/names';
import { Dialog } from '../a11y/Dialog';
import { ItemIcon } from '../items/ItemIcon';
import { TrainingCard } from '../lessons/TrainingCard';
import { useT } from '../i18n/use-i18n';

export interface BattleHelpProps {
  readonly battle: BattleState;
  readonly enemy: EnemyId;
  readonly rank: FoeRank;
  readonly supplies: readonly SupplyId[];
  /** Técnicas que o jogador tem, mesmo já usadas. */
  readonly owned: readonly TechniqueId[];
  /** Cores das peças, para o treino. */
  readonly style?: CSSProperties;
  readonly onClose: () => void;
}

export function BattleHelp({ battle, enemy, rank, supplies, owned, style, onClose }: BattleHelpProps) {
  const t = useT();
  const [training, setTraining] = useState(false);
  const sheets = SHEET_IDS.filter((id) => battle.config.sheets[id] > 0);
  const base = (kind: HitKind) => `${battle.config.base[kind].force}×${battle.config.base[kind].mult}`;
  if (training) return <TrainingCard apart style={style} onDone={onClose} />;
  return (
    <Dialog labelledBy="battle-help-title" testId="battle-help" onClose={onClose}>
      <div className="modal-card battle-help">
        <h2 id="battle-help-title" className="modal-card__title">{t('help.title')}</h2>
        <button type="button" className="secondary-btn" data-testid="battle-help-training" onClick={() => setTraining(true)}>{t('lesson.route.replay')}</button>
        <h3>{foeName(t, enemy, rank)}</h3>
        {foeAbout(t, enemy, rank, battle.config.quirk).map((line) => <p key={line}>{line}</p>)}
        <h3>{t('help.damage')}</h3>
        <p>{t('help.formula')}</p>
        <ul>
          <li>{t('help.bases', { straight: base('straight'), diagonal: base('diagonal'), double: base('double') })}</li>
          <li>{t('help.execution', { execution: base('execution') })}</li>
          <li>{t('help.row', { n: ROW_MULT })}</li>
          <li>{battle.config.chainMult ? t('battle.chainText') : t('battle.chainOff')}</li>
          <li><strong>{t('battle.velha')}:</strong> {t('battle.velhaText', battle.config.velha)}</li>
        </ul>
        <h3>{t('help.relics')}</h3>
        {battle.relics.length === 0 ? <p>{t('battle.noRelics')}</p> : null}
        <ul>
          {battle.relics.map((relic) => (
            <li key={relic.id}><ItemIcon id={relic.id} finish={relic.finish} /> <strong>{relicName(t, relic)}:</strong> {relicLines(t, relic).join('. ')}</li>
          ))}
        </ul>
        {supplies.length === 0 ? null : (
          <ul>
            {supplies.map((id) => (
              <li key={id}><ItemIcon id={id} /> <strong>{t(`supply.${id}.name`)}:</strong> {supplyText(t, id)}. {t('battle.supplyOnce')}</li>
            ))}
          </ul>
        )}
        {sheets.length === 0 ? null : (
          <>
            <h3>{t('shop.sheets')}</h3>
            <ul data-testid="help-sheets">
              {sheets.map((id) => (
                <li key={id}><ItemIcon id={id} /> <strong>{sheetName(t, id, battle.config.sheets[id])}:</strong> {sheetText(t, id, battle.config.sheets[id])}</li>
              ))}
            </ul>
          </>
        )}
        <h3>{t('help.techniques')}</h3>
        <ul>
          {owned.map((id) => (
            <li key={id}><strong>{t(`technique.${id}.name`)}:</strong> {t(`technique.${id}.text`)}</li>
          ))}
        </ul>
        <p>{t('technique.when')} {t('technique.gain')}</p>
        <button type="button" className="primary-btn" autoFocus data-testid="battle-help-close" onClick={onClose}>{t('help.close')}</button>
      </div>
    </Dialog>
  );
}

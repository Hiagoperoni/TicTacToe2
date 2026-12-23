/** "Como funciona" (SPEC-014 I18): a conta, as suas relíquias e as técnicas. */

import type { BattleState, EnemyId, HitKind, SupplyId, TechniqueId } from '@ttt/shared/contracts';
import { relicLines, relicName, supplyText } from '../i18n/names';
import { Dialog } from '../a11y/Dialog';
import { ItemIcon } from '../items/ItemIcon';
import { useT } from '../i18n/use-i18n';

export interface BattleHelpProps {
  readonly battle: BattleState;
  readonly enemy: EnemyId;
  readonly supplies: readonly SupplyId[];
  /** Técnicas que o jogador tem, mesmo já usadas. */
  readonly owned: readonly TechniqueId[];
  readonly onClose: () => void;
}

export function BattleHelp({ battle, enemy, supplies, owned, onClose }: BattleHelpProps) {
  const t = useT();
  const base = (kind: HitKind) => `${battle.config.base[kind].force}×${battle.config.base[kind].mult}`;
  return (
    <Dialog labelledBy="battle-help-title" testId="battle-help" onClose={onClose}>
      <div className="modal-card battle-help">
        <h2 id="battle-help-title" className="modal-card__title">{t('help.title')}</h2>
        <h3>{t(`enemy.${enemy}.name`)}</h3>
        <p>{t(`enemy.${enemy}.text`)}</p>
        <h3>{t('help.damage')}</h3>
        <p>{t('help.formula')}</p>
        <ul>
          <li>{t('help.bases', { straight: base('straight'), diagonal: base('diagonal'), double: base('double') })}</li>
          <li>{t('help.execution', { execution: base('execution') })}</li>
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

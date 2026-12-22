/** "Como funciona" (SPEC-014 I18): a conta, as suas relíquias e as técnicas. */

import type { BattleState, EnemyId, TechniqueId } from '@ttt/shared/contracts';
import { BATTLE_COPY as B, ENEMY_COPY, relicText } from '../copy/battle';

export interface BattleHelpProps {
  readonly battle: BattleState;
  readonly enemy: EnemyId;
  /** Técnicas que o jogador tem, mesmo já usadas. */
  readonly owned: readonly TechniqueId[];
  readonly onClose: () => void;
}

export function BattleHelp({ battle, enemy, owned, onClose }: BattleHelpProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="battle-help-title"
      data-testid="battle-help"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="modal-card battle-help">
        <h2 id="battle-help-title" className="modal-card__title">{B.help.title}</h2>
        <h3>{ENEMY_COPY[enemy].name}</h3>
        <p>{ENEMY_COPY[enemy].text}</p>
        <h3>{B.help.damage}</h3>
        <p>{B.help.formula}</p>
        <ul>
          {B.help.bases(battle.config).map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>{B.chainText}</li>
        </ul>
        <h3>{B.help.relics}</h3>
        {battle.relics.length === 0 ? <p>{B.noRelics}.</p> : null}
        <ul>
          {battle.relics.map((relic) => (
            <li key={relic.id}><strong>{B.relics[relic.id].name}{B.level(relic.level)}:</strong> {relicText(relic)}</li>
          ))}
        </ul>
        <h3>{B.help.techniques}</h3>
        <ul>
          {owned.map((id) => (
            <li key={id}><strong>{B.techniques[id].name}:</strong> {B.techniques[id].text}</li>
          ))}
        </ul>
        <p>{B.technique.when} {B.technique.gain}</p>
        <button type="button" className="primary-btn" autoFocus data-testid="battle-help-close" onClick={onClose}>{B.help.close}</button>
      </div>
    </div>
  );
}

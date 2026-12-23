/** "Deu Velha" guardada (SPEC-017 §5.2): uma marca por Velha, ao lado da corrente. */

import type { BattleState } from '@ttt/shared/contracts';
import { useT } from '../i18n/use-i18n';
import { Tip } from './Tip';

export function VelhaMarks({ battle, acting }: { readonly battle: BattleState; readonly acting: boolean }) {
  const t = useT();
  const { velha, config } = battle;
  const { max, mult } = config.velha;
  return (
    <Tip title={t('battle.velha')} lines={[t('battle.velhaText', { max, mult })]}>
      <span tabIndex={0} role="img" aria-label={t('battle.velhaNow', { now: velha, max })} className={`me__chain me__velha${velha > 0 ? ' me__chain--on' : ''}${acting ? ' is-acting' : ''}`} data-testid="velha" data-velha={velha}>
        {t('battle.velha')}
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={i < velha ? 'on' : undefined} aria-hidden="true" />
        ))}
      </span>
    </Tip>
  );
}

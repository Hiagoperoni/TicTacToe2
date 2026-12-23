/** O aviso do chefe (SPEC-017 §2.3): o que vai fazer, onde e em quantos turnos. */

import type { BattleState, TechniqueUse } from '@ttt/shared/contracts';
import { quadrantName } from '../i18n/names';
import type { Translate } from '../i18n/types';

export interface Warning {
  readonly what: string;
  /** Técnica copiada e alvo; vazio quando não há o que mirar. */
  readonly where: string;
}

/** Quadrantes que o golpe vai mexer. */
export const targetsOf = (plan: TechniqueUse | null): readonly number[] => (plan === null ? [] : plan.id === 'swap' ? [plan.a, plan.b] : [plan.board]);

export function strikeWarning(t: Translate, battle: BattleState, plan: TechniqueUse | null): Warning {
  const { strike } = battle.config.phases[battle.boardNumber - 1]!;
  if (strike === 'none') {
    const { greed } = battle.config;
    return { what: greed === null ? t('battle.noStrike') : t('battle.greed', { n: greed.steal }), where: '' };
  }
  const what = t(`battle.strike.${strike}`, { n: battle.strikeIn });
  if (strike === 'rush') return { what, where: '' };
  const [a, b] = targetsOf(plan).map((board) => quadrantName(t, board));
  const target = a === undefined ? t('battle.noTarget') : b === undefined ? t('battle.target', { quadrant: a }) : t('battle.targets', { a, b });
  if (strike !== 'echo') return { what, where: target };
  return { what, where: `${t(`technique.${plan?.id ?? battle.lastTechnique ?? 'invert'}.name`)} · ${target}` };
}

/** O aviso do chefe (SPEC-017 §2.3): o que vai fazer, onde e em quantos turnos. */

import type { BattleState, StrikePlan } from '@ttt/shared/contracts';
import { MARKS } from '@ttt/shared/battle';
import { quadrantName } from '../i18n/names';
import type { Translate } from '../i18n/types';

export interface Warning {
  readonly what: string;
  /** Técnica copiada e alvo; vazio quando não há o que mirar. */
  readonly where: string;
}

/** Quadrantes que o golpe vai mexer; o giro do tabuleiro mexe em todos, e a frase diz. */
export const targetsOf = (plan: StrikePlan | null): readonly number[] => (plan === null ? [] : plan.id === 'swap' ? [plan.a, plan.b] : 'board' in plan ? [plan.board] : []);

/** A panela só vale o dobro depois de travada: até lá o alvo ainda pode mudar, e mostrá-lo enganaria (SPEC-036 §6). */
const choosing = ({ config, boardNumber, strikeIn, envelope }: BattleState): boolean => config.phases[boardNumber - 1]!.strike === 'bomb' && envelope === null && strikeIn > MARKS.bomb!;
export const shownPlan = (battle: BattleState, plan: StrikePlan | null): StrikePlan | null => (choosing(battle) ? null : plan);

export function strikeWarning(t: Translate, battle: BattleState, plan: StrikePlan | null): Warning {
  const { strike } = battle.config.phases[battle.boardNumber - 1]!;
  if (strike === 'none') {
    const { greed, repeatDivisor, quirk } = battle.config;
    if (quirk !== null) return { what: t(`quirk.${quirk}.name`), where: t(`quirk.${quirk}.text`) };
    if (repeatDivisor > 1) return { what: t('battle.repeat', { n: repeatDivisor }), where: battle.lastKind === null ? '' : t('battle.repeatLast', { kind: t(`battle.kind.${battle.lastKind}`) }) };
    return { what: greed === null ? t('battle.noStrike') : t('battle.greed', { n: greed.steal }), where: '' };
  }
  const what = t(`battle.strike.${strike}`, { n: battle.strikeIn });
  if (strike === 'rush') return { what, where: '' };
  if (choosing(battle)) return { what, where: t('battle.choosing') };
  if (strike === 'shine') return { what, where: battle.shine ? t('battle.shineNow') : '' };
  if (strike === 'press') return { what, where: plan?.id === 'press' ? t('battle.pressNow', { n: plan.amount }) : t('battle.noTarget') };
  if (strike === 'redo') return { what, where: plan?.id === 'redo' ? t('battle.redoNow', { n: plan.amount }) : t('battle.noTarget') };
  const [a, b] = targetsOf(plan).map((board) => quadrantName(t, board));
  const target = plan?.id === 'carousel' ? t('battle.targetAll') : a === undefined ? t('battle.noTarget') : b === undefined ? t('battle.target', { quadrant: a }) : t('battle.targets', { a, b });
  if (strike !== 'echo') return { what, where: target };
  return { what, where: `${t(`technique.${battle.lastTechnique ?? 'invert'}.name`)} · ${target}` };
}

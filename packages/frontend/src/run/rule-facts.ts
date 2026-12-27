/**
 * O que muda de umas regras para outras, em frases (SPEC-021 §2.3). Cadernos e tintas são
 * descritos a partir dos números do motor: o texto não tem como ficar desatualizado.
 */

import type { RunRules } from '@ttt/shared/contracts';
import type { Translate } from '../i18n/types';

export interface Fact {
  readonly good: boolean;
  readonly text: string;
}

/** Diferença de um campo numérico: positiva, negativa ou nenhuma. */
type Numeric = { [K in keyof RunRules]: RunRules[K] extends number ? K : never }[keyof RunRules];

export function factsOf(t: Translate, from: RunRules, to: RunRules): readonly Fact[] {
  const facts: Fact[] = [];
  const say = (when: boolean, good: boolean, text: () => string): void => {
    if (when) facts.push({ good, text: text() });
  };
  const more = (key: Numeric): number => to[key] - from[key];
  const turned = (key: 'sellsTechniques' | 'canSell' | 'chainMult' | 'freeReroll' | 'flatReroll'): boolean => to[key] !== from[key];
  const { force } = to;

  say(more('startGold') > 0, true, () => t('fact.startGold', { n: to.startGold }));
  for (const id of to.startRelics) say(!from.startRelics.includes(id), true, () => t('fact.startRelic', { relic: t(`relic.${id}.name`) }));
  say(to.startTechniques.length > from.startTechniques.length, true, () => t('fact.startTechniques', { list: to.startTechniques.map((id) => t(`technique.${id}.name`)).join(', ') }));
  say(more('playerLife') > 0, true, () => t('fact.life', { n: to.playerLife }));
  say(force.diagonal > from.force.diagonal, true, () => t('fact.diagonal'));
  say(force.execution > from.force.execution, true, () => t('fact.execution'));
  say(more('relicSlots') > 0, true, () => t('fact.slot', { n: more('relicSlots') }));
  say(more('interestMax') > 0, true, () => t('fact.interest', { n: to.interestMax }));
  say(more('prizeBonus') > 0, true, () => t('fact.prizeMore', { n: more('prizeBonus') }));
  say(more('shopSize') > 0, true, () => t('fact.shopSize', { n: to.shopSize }));
  say(turned('flatReroll'), true, () => t('fact.flatReroll'));
  say(turned('freeReroll'), true, () => t('fact.freeReroll'));
  say(to.supplyPrice !== null && from.supplyPrice === null, true, () => t('fact.supplyPrice', { n: to.supplyPrice! }));
  say(more('pageBonus') > 0, true, () => t('fact.pages', { n: more('pageBonus') }));

  say(to.bossLifeFactor > from.bossLifeFactor, false, () => t('fact.bossLife', { n: Math.round((to.bossLifeFactor / from.bossLifeFactor - 1) * 100) }));
  say(more('playerLife') < 0, false, () => (more('playerLife') === -1 ? t('fact.lifeLess') : t('fact.life', { n: to.playerLife })));
  say(more('smarter') > 0, false, () => t('fact.smarter'));
  say(more('strikeSooner') > 0, false, () => t('fact.sooner'));
  say(force.straight < from.force.straight, false, () => t('fact.straight'));
  say(more('boards') < 0, false, () => t('fact.boards'));
  say(turned('chainMult'), false, () => t('fact.noChain'));
  say(more('prizeBonus') < 0, false, () => t('fact.prizeLess', { n: -more('prizeBonus') }));
  say(more('upgradeExtra') > 0, false, () => t('fact.upgradeExtra', { n: more('upgradeExtra') }));
  say(turned('sellsTechniques'), false, () => t('fact.noTechniques'));
  say(turned('canSell'), false, () => t('fact.noSell'));
  return facts;
}

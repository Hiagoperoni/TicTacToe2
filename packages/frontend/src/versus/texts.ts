/** Frases da partida com poderes, iguais na tela, no leitor de tela e no replay. */

import type { TechniqueId, TechniqueUse } from '@ttt/shared/contracts';
import type { ReplayFrame } from '@ttt/shared/notation';
import { VERSUS_CONFIG, versusEngine } from '@ttt/shared/versus';
import { quadrantName } from '../i18n/names';
import type { Translate } from '../i18n/types';

type OfferedId = Exclude<TechniqueId, 'invert' | 'tear'>;
/** Rasgo e Inversão não entram no sorteio (SPEC-032). */
export const isOffered = (id: TechniqueId): id is OfferedId => id !== 'invert' && id !== 'tear';

export const powerName = (t: Translate, id: TechniqueId): string => t(`technique.${id}.name`);

/** A Bombinha da História fala em dano, que aqui não existe. */
export const powerText = (t: Translate, id: TechniqueId): string => (id === 'bomb' ? t('versus.bomb') : t(`technique.${id}.text`));

/** Uma linha, para caber na carta. Só para quem está no sorteio da oferta. */
export const powerShort = (t: Translate, id: OfferedId): string => t(`versus.short.${id}`);

export const boardsOf = (use: TechniqueUse): readonly number[] => (use.id === 'swap' ? [use.a, use.b] : use.id === 'carousel' ? [] : [use.board]);

export function useText(t: Translate, who: string, use: TechniqueUse): string {
  const power = powerName(t, use.id);
  const target = boardsOf(use).map((b) => quadrantName(t, b)).join(', ');
  return target === '' ? t('versus.used', { who, power }) : t('versus.usedOn', { who, power, target });
}

/** Passo do replay que não é lance; `null` quando é. */
export function actionText(t: Translate, frame: ReplayFrame, before: ReplayFrame | undefined, seed: number): string | null {
  const { action, player } = frame;
  if (action === undefined || before === undefined || player === null || action.kind === 'move') return null;
  const who = player === 1 ? 'X' : 'O';
  if (action.kind === 'use') return useText(t, who, action.use);
  const turn = Math.floor((before.state.moveCount - (player - 1)) / 2) + 1;
  const round = (VERSUS_CONFIG.offerTurns as readonly number[]).indexOf(turn) as 0 | 1 | 2;
  return t('versus.chose', { who, power: powerName(t, versusEngine.offerOf(seed, round)[action.option]) });
}

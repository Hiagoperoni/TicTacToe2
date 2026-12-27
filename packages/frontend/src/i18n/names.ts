/** Nomes formados a partir de índices e ids do motor. */

import type { EnemyId, FinishId, FoeRank, Ink, OwnedRelic, QuirkId, SheetId, SupplyId, Unlock } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, FINISHES, RELIC_LEVELS, SHEET_STEP } from '@ttt/shared/battle';
import { ENEMIES, FOES, SUPPLIES } from '@ttt/shared/run';
import type { MessageKey, Translate } from './types';

/** Nome espacial do quadrante, índice = `board` (0..8, linha a linha). */
export function quadrantName(t: Translate, board: number): string {
  if (!Number.isInteger(board) || board < 0 || board > 8) throw new RangeError(`quadrante inválido: ${board}`);
  return t(`quadrant.${board}` as MessageKey);
}

export const inkName = (t: Translate, ink: Ink): string => t(`ink.${ink}.name`);

export const unlockName = (t: Translate, unlock: Unlock): string => {
  if (unlock.kind === 'enemy') return t(`enemy.${unlock.id}.name`);
  return unlock.kind === 'relic' ? t(`relic.${unlock.id}.name`) : t(`notebook.${unlock.id}.name`);
};

/** "Esquadro II": o nível 1 não aparece. */
export const relicName = (t: Translate, { id, level }: OwnedRelic): string => t(`relic.${id}.name`) + (level > 1 ? ` ${'I'.repeat(level)}` : '');

export const relicText = (t: Translate, { id, level }: OwnedRelic): string => t(`relic.${id}.text`, { n: RELIC_LEVELS[id][level] });

export const finishText = (t: Translate, id: FinishId): string => t(`finish.${id}.text`, { n: FINISHES[id] });

/** O efeito da relíquia e, se houver, o do acabamento. */
export const relicLines = (t: Translate, relic: OwnedRelic): string[] => [
  relicText(t, relic),
  ...(relic.id === 'matamoscas' && (relic.stack ?? 0) > 0 ? [t('relic.matamoscas.now', { n: relic.stack! })] : []),
  ...(relic.finish === undefined ? [] : [`${t(`finish.${relic.finish}.name`)}: ${finishText(t, relic.finish)}`]),
];

const SUPPLY_AMOUNT: Readonly<Record<SupplyId, number>> = { cafe: SUPPLIES.life, cola: SUPPLIES.velha, apontador: SUPPLIES.firstHit, mataborrao: SUPPLIES.strikeDelay, rascunho: SUPPLIES.draft };

/** O efeito, sem dizer quando: na loja, `supply.when` vem antes. */
export const supplyText = (t: Translate, id: SupplyId): string => t(`supply.${id}.text`, { n: SUPPLY_AMOUNT[id] });

/** "Folha Reta II": como nas relíquias, o nível 1 não aparece. */
export const sheetName = (t: Translate, id: SheetId, level: number): string => t(`sheet.${id}.name`) + (level > 1 ? ` ${'I'.repeat(level)}` : '');

/** O total que a folha soma no nível dado; `velhaMax` diz o novo limite. */
export const sheetText = (t: Translate, id: SheetId, level: number): string => t(`sheet.${id}.text`, { n: level * SHEET_STEP[id] + (id === 'velhaMax' ? BATTLE_CONFIG.velha.max : 0) });

export const foeName = (t: Translate, enemy: EnemyId, rank: FoeRank): string => (rank === 'boss' ? t(`enemy.${enemy}.name`) : t(`foe.${rank}.name`));

/** O que este adversário faz, em frases. O golpe do Agiota tem números próprios no miniboss. */
/** O que muda na metade da vida do chefe; sem golpe por turnos, ele só segura. */
export const halfText = (t: Translate, enemy: EnemyId): string => [t('boss.half'), ...(ENEMIES[enemy].phases[0]!.strike === 'none' ? [] : [t('boss.halfPower')]), t('boss.tear')].join(' ');

export function foeAbout(t: Translate, enemy: EnemyId, rank: FoeRank, quirk: QuirkId | null = null): readonly string[] {
  if (rank === 'boss') return [t(`enemy.${enemy}.text`), halfText(t, enemy)];
  if (rank === 'minion') return [quirk === null ? t('foe.minion.text') : `${t(`quirk.${quirk}.name`)}: ${t(`quirk.${quirk}.text`)}`];
  return [t('foe.elite.text'), enemy === 'agiota' ? t('battle.greed', { n: FOES.elite.steal }) : t(`enemy.${enemy}.text`)];
}

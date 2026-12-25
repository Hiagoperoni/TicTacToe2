/** O que os itens fazem fora da conta do dano (SPEC-020): materiais na luta e ouro na vitória. */

import type { BattleConfig, OwnedRelic, RunState, SupplyId } from '../contracts';
import { FINISHES, RELIC_LEVELS } from '../battle';

/** O quanto cada material dá (`draft` em % da vida do inimigo). Calibrar SÓ aqui. */
export const SUPPLIES = { life: 1, velha: 2, firstHit: 2, strikeDelay: 5, draft: 15 } as const;

const drafted = (life: number): number => Math.round(life * (1 - SUPPLIES.draft / 100));

const EFFECTS: Readonly<Record<SupplyId, (c: BattleConfig) => BattleConfig>> = {
  cafe: (c) => ({ ...c, playerLife: c.playerLife + SUPPLIES.life, startLife: c.startLife + SUPPLIES.life }),
  cola: (c) => ({ ...c, boons: { ...c.boons, velha: SUPPLIES.velha } }),
  apontador: (c) => ({ ...c, boons: { ...c.boons, firstHit: SUPPLIES.firstHit } }),
  mataborrao: (c) => ({ ...c, boons: { ...c.boons, strikeDelay: SUPPLIES.strikeDelay } }),
  rascunho: (c) => ({ ...c, bossLife: drafted(c.bossLife) }),
};

/** Vida do próximo inimigo no mapa, já com a Folha de Rascunho que está na bolsa. */
export const withDraft = ({ supplies }: Pick<RunState, 'supplies'>, life: number): number => (supplies.includes('rascunho') ? drafted(life) : life);

export const withSupplies = (config: BattleConfig, supplies: readonly SupplyId[]): BattleConfig => supplies.reduce((c, id) => EFFECTS[id](c), config);

/** Ouro que as relíquias rendem por vitória. */
export const itemGold = (relics: readonly OwnedRelic[]): number =>
  relics.reduce((sum, r) => sum + (r.id === 'bilhete' ? RELIC_LEVELS.bilhete[r.level] : 0) + (r.finish === 'folhadeouro' ? FINISHES.folhadeouro : 0), 0);

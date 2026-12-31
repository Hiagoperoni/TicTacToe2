/** Run da campanha (SPEC-015 · SPEC-018 · SPEC-023): mapa, lutas, ouro, loja, cadernos e tintas. */

export { ENEMIES, FINISH_PRICE, FOES, RELIC_PRICE, RISK, RIVALS, RUN_CONFIG, SHEET_PRICE, STAGE_BOSSES, SUPPLY_PRICE } from './config';
export { totalIncome } from './economy';
export { FIRST_RELICS, runEngine } from './engine';
export { isLastShop } from './view';
export { SUPPLIES, itemGold, withSupplies } from './items';
export { FIRST_ENEMIES, isConsistent, mendRun, nodeOf, pageOf, pagesWon } from './map';
export { BASE_RULES } from './notebooks';
export { convertRun, type RunFive } from './convert';

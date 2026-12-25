/** Cadernos (SPEC-018 §2.1): o que cada um muda nas regras da run. Calibrar SÓ aqui. */

import type { NotebookId, RunRules, RunSetup } from '../contracts';
import { BATTLE_CONFIG } from '../battle';
import { RUN_CONFIG as C } from './config';
import { withInks } from './inks';

const { straight, diagonal, double, execution } = BATTLE_CONFIG.base;
const FORCE: RunRules['force'] = { straight: straight.force, diagonal: diagonal.force, double: double.force, execution: execution.force };

export const BASE_RULES: RunRules = {
  playerLife: BATTLE_CONFIG.playerLife,
  relicSlots: BATTLE_CONFIG.relicSlots,
  startGold: 0,
  startRelics: [],
  startTechniques: [],
  sellsTechniques: true,
  interestMax: C.interestMax,
  prizeBonus: 0,
  flawless: C.flawless,
  flatReroll: false,
  freeReroll: false,
  shopSize: C.shopSize,
  supplyPrice: null,
  upgradeExtra: 0,
  canSell: true,
  chainMult: true,
  force: FORCE,
  boards: BATTLE_CONFIG.phases.length,
  bossLifeFactor: 1,
  strikeSooner: 0,
  smarter: 0,
  pageBonus: 0,
};

/** Vantagens e preços (SPEC-021 §2.2). A tela lê daqui: o texto não pode divergir. */
export const NOTEBOOKS: Readonly<Record<NotebookId, Partial<RunRules>>> = {
  velho: { startGold: 3, freeReroll: true },
  receitas: { startTechniques: ['invert', 'rotate', 'swap'], sellsTechniques: false, bossLifeFactor: 1.6, supplyPrice: 1 },
  contas: { interestMax: 10, prizeBonus: -1, startGold: 5 },
  caligrafia: { force: { ...FORCE, diagonal: FORCE.diagonal * 2, straight: FORCE.straight / 2 }, startRelics: ['esquadro'], bossLifeFactor: 1.15 },
  rascunho: { flatReroll: true, shopSize: 6, canSell: false, upgradeExtra: 1 },
  capadura: { playerLife: 5, startRelics: ['fita'], chainMult: false, bossLifeFactor: 1.05 },
  rasgado: { force: { ...FORCE, execution: FORCE.execution * 2 }, relicSlots: BATTLE_CONFIG.relicSlots + 1, playerLife: BATTLE_CONFIG.playerLife - 1 },
};

export const rulesOf = ({ notebook, ink }: Pick<RunSetup, 'notebook' | 'ink'>): RunRules => withInks({ ...BASE_RULES, ...NOTEBOOKS[notebook] }, ink);

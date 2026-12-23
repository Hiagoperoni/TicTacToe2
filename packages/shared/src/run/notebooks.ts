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
  startTechniques: [],
  sellsTechniques: true,
  interestMax: C.interestMax,
  prizeBonus: 0,
  flawless: C.flawless,
  flatReroll: false,
  canSell: true,
  chainMult: true,
  force: FORCE,
  boards: BATTLE_CONFIG.phases.length,
  bossLifeFactor: 1,
  strikeSooner: 0,
  smarter: 0,
};

/** Sempre uma vantagem e um preço. */
export const NOTEBOOKS: Readonly<Record<NotebookId, Partial<RunRules>>> = {
  velho: {},
  receitas: { startTechniques: ['invert', 'rotate', 'swap'], sellsTechniques: false, bossLifeFactor: 1.5 },
  contas: { interestMax: 10, prizeBonus: -1 },
  caligrafia: { force: { ...FORCE, diagonal: FORCE.diagonal * 2, straight: FORCE.straight / 2 } },
  rascunho: { flatReroll: true, canSell: false },
  capadura: { playerLife: 5, chainMult: false },
  rasgado: { force: { ...FORCE, execution: FORCE.execution * 2 }, boards: 2 },
};

export const rulesOf = ({ notebook, ink }: Pick<RunSetup, 'notebook' | 'ink'>): RunRules => withInks({ ...BASE_RULES, ...NOTEBOOKS[notebook] }, ink);

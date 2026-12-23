/** Materiais: valem só na próxima luta (SPEC-020 §2.3). */
export const SUPPLY_IDS = ['cafe', 'cola', 'apontador', 'mataborrao', 'rascunho'] as const;
export type SupplyId = (typeof SUPPLY_IDS)[number];

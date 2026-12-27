/**
 * Luta contra chefe (SPEC-014 · ADR-015). Puro: só `domain`, `contracts` e o PRNG. A
 * simulação (`./simulate`) usa a IA e por isso não é exportada aqui.
 */

export { BATTLE_CONFIG, BLAST_PER_PIECE, DEFUSE_MULT, TURNS, COFRINHO_STEP, FINISHES, NO_SHEETS, RELIC_LEVELS, ROW_MULT, SHARP_MULT, SHEET_STEP, simpleLoadout, relicPower, slotsUsed, techniquesWith } from './config';
export { battleEngine } from './engine';
export { MARKS } from './strike';
export { foeMove, thinkingOf } from './foe-move';
export { act, replay } from './replay';

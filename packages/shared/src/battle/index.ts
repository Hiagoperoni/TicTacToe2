/**
 * Luta contra chefe (SPEC-014 · ADR-015). Puro: só `domain`, `contracts` e o PRNG. A
 * simulação (`./simulate`) usa a IA e por isso não é exportada aqui.
 */

export { BATTLE_CONFIG } from './config';
export { battleEngine } from './engine';

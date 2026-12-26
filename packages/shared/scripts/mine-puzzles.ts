/**
 * Gera `packages/shared/src/puzzles/pack.ts` (SPEC-010 B3 · ADR-012 §3).
 * Uso: npx tsx packages/shared/scripts/mine-puzzles.ts
 * Determinístico: mesmas sementes (MINE_CONFIG) ⇒ mesmo pacote.
 */

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MINE_CONFIG, minePuzzles } from '../src/puzzles/mine';

const started = Date.now();
const pack = minePuzzles(MINE_CONFIG);
const counts = [1, 2, 3, 4].map((k) => `${k}:${pack.filter((p) => p.winIn === k).length}`).join(' ');
const body = pack.map((p) => `  { id: '${p.id}', winIn: ${p.winIn}, fen: '${p.fen}', line: '${p.line}' },`).join('\n');
const file = `/**
 * GERADO por packages/shared/scripts/mine-puzzles.ts — NÃO EDITAR À MÃO (SPEC-010 · ADR-012).
 * Sementes: seedBase=${MINE_CONFIG.seedBase}, games=${MINE_CONFIG.games}, iterations=${MINE_CONFIG.iterations}.
 * Puzzles por nível (vence em k): ${counts}. Cada um é provado pelo teste pack.test.ts.
 */

import type { Puzzle } from '../contracts/puzzle';

export const PUZZLE_PACK: readonly Puzzle[] = [
${body}
];
`;
writeFileSync(fileURLToPath(new URL('../src/puzzles/pack.ts', import.meta.url)), file);
console.log(`pack.ts: ${pack.length} puzzles (${counts}) em ${((Date.now() - started) / 1000).toFixed(1)}s`);

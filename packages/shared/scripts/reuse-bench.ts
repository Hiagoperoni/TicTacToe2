/**
 * Ganho do reaproveitamento da árvore (SPEC-011 I9): Mestre COM reaproveitamento
 * contra Mestre SEM, mesmo orçamento de iterações por lance (determinístico),
 * cores alternadas, aberturas sorteadas. Uso:
 *   npx tsx packages/shared/scripts/reuse-bench.ts [jogos=40] [iterações=750|tempo] [semente=7000] [nível=mestre]
 * `tempo` usa o orçamento real do nível (45 ms): mede o ganho com a mesma latência.
 */
import { applyMove, createInitialState, legalMoves, type GameState } from '../src/domain';
import { search } from '../src/ai/mcts';
import { optionsFor } from '../src/ai/difficulty';
import { createRng } from '../src/ai/rng';
import type { SearchTree } from '../src/ai/tree';

const games = Number(process.argv[2] ?? 40);
const byTime = process.argv[3] === 'tempo';
const iterations = byTime ? 0 : Number(process.argv[3] ?? 750);
const level = (process.argv[5] ?? 'mestre') as 'competitivo' | 'mestre';
let wins = 0;
let losses = 0;
let draws = 0;
let carried = 0;
let turns = 0;
const t0 = performance.now();
for (let g = 0; g < games; g++) {
  const rng = createRng(Number(process.argv[4] ?? 7_000) + g);
  let state: GameState = createInitialState();
  for (let i = 0; i < 2; i++) state = applyMove(state, legalMoves(state)[rng.nextInt(legalMoves(state).length)]!);
  const reuseSide = g % 2 === 0 ? 1 : 2;
  let tree: SearchTree | null = null;
  let ply = 0;
  while (state.status === 'in_progress') {
    const base = optionsFor(level, 1_000 * g + ply);
    const opts = byTime ? base : { ...base, iterations, timeBudgetMs: 0 };
    const mine = state.player === reuseSide;
    const r = search(state, opts, mine ? tree : null);
    if (mine) {
      tree = r.tree;
      carried += r.reusedVisits / (r.reusedVisits + r.iterations);
      turns++;
    }
    state = applyMove(state, r.move!);
    ply++;
  }
  if (state.winner === reuseSide) wins++;
  else if (state.winner === null) draws++;
  else losses++;
}
const score = (wins + draws / 2) / games;
console.log(`${level} jogos=${games} ${byTime ? 'orçamento=tempo do nível' : `iterações=${iterations}`} · com reaproveitamento: ${wins}V ${draws}E ${losses}D (${(100 * score).toFixed(1)}%)`);
console.log(`visitas herdadas na raiz: ${(100 * carried / turns).toFixed(1)}% do total por lance · ${((performance.now() - t0) / 1000).toFixed(0)} s`);

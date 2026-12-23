/**
 * Relatório de equilíbrio da run (SPEC-015 §5.3), dividido em processos. Uso:
 *   npx tsx packages/shared/scripts/simulate-run.ts [runs=80] [1ª semente=1]
 */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { FIGHT_COUNT } from '../src/contracts';
import { simulateRun, type RunReport } from '../src/run/simulate';

const runs = Number(process.argv[2] ?? 80);
const firstSeed = Number(process.argv[3] ?? 1);
const MAX_SHARDS = 8;
const BUYERS = ['spender', 'saver'] as const;
type Buyer = (typeof BUYERS)[number];

type Reports = Readonly<Record<Buyer, RunReport[]>>;
const play = (seeds: readonly number[]): Reports => ({
  spender: seeds.map((s) => simulateRun('spender', s)),
  saver: seeds.map((s) => simulateRun('saver', s)),
});
const median = (ns: readonly number[]): number => [...ns].sort((a, b) => a - b)[Math.floor(ns.length / 2)] ?? 0;
const pct = (part: number, total: number): string => (total === 0 ? '-' : `${Math.round((100 * part) / total)}%`);

function report(buyer: Buyer, rs: readonly RunReport[]): void {
  const won = rs.filter((r) => r.won);
  console.log(`\n# ${buyer}: ${pct(won.length, rs.length)} de runs vencidas (${rs.length}) | lances por run vencida ${median(won.map((r) => r.moves.reduce((a, b) => a + b, 0)))} | juros por run ${(rs.reduce((t, r) => t + r.interest, 0) / rs.length).toFixed(1)}`);
  for (let fight = 1; fight <= FIGHT_COUNT; fight++) {
    const reached = rs.filter((r) => r.moves.length >= fight);
    const passed = reached.filter((r) => r.won || r.fight > fight);
    console.log(`luta ${fight}: vitória ${pct(passed.length, reached.length)} de ${reached.length} | lances ${median(reached.map((r) => r.moves[fight - 1]!))}`);
  }
  const wins = rs.flatMap((r) => r.velha.wins);
  const all = (pick: (r: RunReport) => number): number => rs.reduce((t, r) => t + pick(r), 0);
  console.log(`Velha: em ${pct(wins.filter(Boolean).length, wins.length)} das lutas vencidas | ${pct(all((r) => r.velha.damage), all((r) => r.velha.total))} do dano`);
  console.log(`maior golpe: mediana ${median(rs.map((r) => r.best))}, máximo ${Math.max(...rs.map((r) => r.best))}`);
}

if (process.send !== undefined && process.env.RUN_SHARD !== undefined) {
  process.send(play(JSON.parse(process.env.RUN_SHARD) as number[]), () => process.disconnect?.());
} else {
  const shards = Math.max(1, Math.min(MAX_SHARDS, availableParallelism() - 2, runs));
  const seeds = Array.from({ length: runs }, (_, i) => firstSeed + i);
  const parts = await Promise.all(
    Array.from({ length: shards }, (_, k) => new Promise<Reports>((resolve, reject) => {
      const env = { ...process.env, RUN_SHARD: JSON.stringify(seeds.filter((_, i) => i % shards === k)) };
      const child = fork(fileURLToPath(import.meta.url), [], { env });
      child.once('message', (r) => resolve(r as Reports));
      child.once('error', reject);
      child.once('exit', (code) => (code === 0 ? undefined : reject(new Error(`processo terminou com ${code}`))));
    })),
  );
  for (const buyer of BUYERS) report(buyer, parts.flatMap((p) => p[buyer]));
}

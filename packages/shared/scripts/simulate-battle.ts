/**
 * Relatório de equilíbrio da luta (SPEC-014 §5.3), dividido em processos. Uso:
 *   npx tsx packages/shared/scripts/simulate-battle.ts [sementes=24] [vida do chefe] [vida do jogador] [combo|classic|both] [1ª semente=1]
 * Cada semente joga uma luta com cada uma das 10 builds, para compará-las nas mesmas condições.
 */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { BATTLE_CONFIG, simpleLoadout } from '../src/battle';
import { SIM_DEFAULTS, relicBuilds, simulateFight, type FightReport, type SimPolicy } from '../src/battle/simulate';
import { RELIC_IDS } from '../src/contracts/battle';

const seeds = Number(process.argv[2] ?? 24);
const bossLife = Number(process.argv[3] ?? BATTLE_CONFIG.bossLife);
const playerLife = Number(process.argv[4] ?? BATTLE_CONFIG.playerLife);
const which = process.argv[5] ?? 'both';
const firstSeed = Number(process.argv[6] ?? 1);
const builds = relicBuilds(RELIC_IDS, BATTLE_CONFIG.relicSlots);
const options = { ...SIM_DEFAULTS, config: { ...BATTLE_CONFIG, bossLife, playerLife } };
const MAX_SHARDS = 8;

/** Uma linha por build. */
type Table = FightReport[][];
const play = (policy: SimPolicy, seedList: readonly number[]): Table => builds.map((b) => seedList.map((s) => simulateFight(simpleLoadout(b), policy, s, options)));

const sum = (rs: readonly FightReport[], pick: (r: FightReport) => number): number => rs.reduce((t, r) => t + pick(r), 0);
const pct = (part: number, total: number): string => `${total === 0 ? 0 : Math.round((100 * part) / total)}%`;
const median = (ns: readonly number[]): number => [...ns].sort((a, b) => a - b)[Math.floor(ns.length / 2)] ?? 0;

function line(name: string, rs: readonly FightReport[]): string {
  const damage = sum(rs, (r) => r.damage);
  return [
    name.padEnd(30),
    `vitórias ${pct(rs.filter((r) => r.won).length, rs.length)}`,
    `lances ${median(rs.map((r) => r.playerMoves))}`,
    `tabuleiros ${(sum(rs, (r) => r.boards) / rs.length).toFixed(1)}`,
    `dano/luta ${Math.round(damage / rs.length)}`,
    `execução ${pct(sum(rs, (r) => r.executionDamage), damage)}`,
    `corrente ${pct(sum(rs, (r) => r.chained), sum(rs, (r) => r.closures))}`,
    `derrota por vida ${rs.filter((r) => r.lossReason === 'life').length}, por tabuleiros ${rs.filter((r) => r.lossReason === 'boards').length}`,
  ].join(' | ');
}

function report(policy: SimPolicy, table: Table): void {
  const all = table.flat();
  console.log(`\n# ${policy} · chefe ${bossLife} · jogador ${playerLife} · ${all.length} lutas`);
  table.forEach((rs, i) => console.log(line(builds[i]!.join('+'), rs)));
  console.log(line('TOTAL', all));
  const active = RELIC_IDS.map((relic) => {
    const withIt = table.filter((_, i) => builds[i]!.includes(relic)).flat();
    return `${relic} ${pct(sum(withIt, (f) => f.sources[relic] ?? 0), sum(withIt, (f) => f.sources.base ?? 0))}`;
  });
  console.log(`golpes em que a relíquia equipada agiu: ${active.join(', ')}`);
}

if (process.send !== undefined && process.env.BATTLE_SHARD !== undefined) {
  const { policy, list } = JSON.parse(process.env.BATTLE_SHARD) as { policy: SimPolicy; list: number[] };
  process.send(play(policy, list), () => process.disconnect?.());
} else {
  const shards = Math.max(1, Math.min(MAX_SHARDS, availableParallelism() - 2, seeds));
  const runShard = (policy: SimPolicy, list: number[]): Promise<Table> =>
    new Promise((resolve, reject) => {
      const child = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { env: { ...process.env, BATTLE_SHARD: JSON.stringify({ policy, list }) } });
      child.once('message', (table) => resolve(table as Table));
      child.once('error', reject);
      child.once('exit', (code) => (code === 0 ? undefined : reject(new Error(`processo terminou com ${code}`))));
    });
  for (const policy of which === 'both' ? (['classic', 'combo'] as const) : [which as SimPolicy]) {
    const lists = Array.from({ length: shards }, (_, k) => Array.from({ length: seeds }, (_, i) => firstSeed + i).filter((_, i) => i % shards === k));
    const parts = await Promise.all(lists.map((list) => runShard(policy, list)));
    report(policy, builds.map((_, i) => parts.flatMap((p) => p[i]!)));
  }
}

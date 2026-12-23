/**
 * Quanto cada item ajuda (SPEC-020 §5), dividido em processos. Uso:
 *   npx tsx packages/shared/scripts/simulate-items.ts [runs por item=120] [itens separados por vírgula]
 * Joga as mesmas sementes com e sem o item, dado de graça: a relíquia no começo da run, o
 * acabamento sobre uma Régua e o material em todas as lutas.
 */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { ENEMY_IDS, FINISH_IDS, RELIC_IDS, SUPPLY_IDS, type FinishId, type OwnedRelic, type RelicId, type RunState, type SupplyId } from '../src/contracts';
import { SIM_DEFAULTS } from '../src/battle/simulate';
import { simulateRun, type Buyer } from '../src/run/simulate';

const [runs = '120', only = ''] = process.argv.slice(2);
const MAX_SHARDS = 12;
const BUYERS: readonly Buyer[] = ['spender', 'saver', 'technician'];
const NONE = 'nada';
const PLAIN = 'regua+nada';

function gift(item: string): (run: RunState) => RunState {
  const give = (relic: OwnedRelic) => (run: RunState): RunState => (run.fight > 1 ? run : { ...run, loadout: { ...run.loadout, relics: [relic] } });
  if (item === PLAIN) return give({ id: 'regua', level: 1 });
  if ((FINISH_IDS as readonly string[]).includes(item)) return give({ id: 'regua', level: 1, finish: item as FinishId });
  if (item.startsWith('material:')) return (run) => ({ ...run, supplies: [item.slice(9) as SupplyId] });
  return item === NONE ? (run) => run : give({ id: item as RelicId, level: 1 });
}

interface Job { readonly item: string; readonly seed: number }
interface Done extends Job { readonly won: boolean; readonly fights: number }
const play = ({ item, seed }: Job): Done => {
  const report = simulateRun(BUYERS[seed % 3]!, seed, { ...SIM_DEFAULTS, policy: 'careful', setup: { relicPool: RELIC_IDS, enemyPool: ENEMY_IDS }, gift: gift(item) });
  return { item, seed, won: report.won, fights: report.fight };
};

if (process.send !== undefined && process.env.JOBS_SHARD !== undefined) {
  process.send((JSON.parse(process.env.JOBS_SHARD) as Job[]).map(play), () => process.disconnect?.());
} else {
  const items = only === '' ? [NONE, ...RELIC_IDS, PLAIN, ...FINISH_IDS, ...SUPPLY_IDS.map((id) => `material:${id}`)] : [NONE, ...only.split(',')];
  const jobs = items.flatMap((item) => Array.from({ length: Number(runs) }, (_, i): Job => ({ item, seed: i + 1 })));
  const shards = Math.max(1, Math.min(MAX_SHARDS, availableParallelism() - 2, jobs.length));
  const parts = await Promise.all(
    Array.from({ length: shards }, (_, k) => new Promise<Done[]>((resolve, reject) => {
      const child = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { env: { ...process.env, JOBS_SHARD: JSON.stringify(jobs.filter((_, i) => i % shards === k)) } });
      child.once('message', (r) => resolve(r as Done[]));
      child.once('error', reject);
      child.once('exit', (code) => (code === 0 ? undefined : reject(new Error(`processo terminou com ${code}`))));
    })),
  );
  const all = parts.flat();
  const rate = (item: string): number => (100 * all.filter((d) => d.item === item && d.won).length) / Number(runs);
  console.log(`% de campanhas vencidas com o item, e a diferença para "${NONE}" (${runs} runs por item)`);
  for (const item of [...items].sort((a, b) => rate(b) - rate(a))) {
    const base = (FINISH_IDS as readonly string[]).includes(item) && items.includes(PLAIN) ? PLAIN : NONE;
    console.log(`${item.padEnd(22)} ${rate(item).toFixed(0).padStart(3)}%  ${(rate(item) - rate(base)).toFixed(0).padStart(4)}`);
  }
}

/**
 * Equilíbrio de cadernos e tintas (SPEC-018 §5.2), dividido em processos. Uso:
 *   npx tsx packages/shared/scripts/simulate-notebooks.ts [runs por célula=40] [cadernos] [tintas] [relíquias=all|first]  [combo|careful] [endless|-] [inimigos=all|first]
 * Ex.: `… 100 velho,contas 1,6`. Com `endless`, quem vence segue pelas páginas em branco.
 */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { ENEMY_IDS, FIGHT_COUNT, INKS, NOTEBOOK_IDS, RELIC_IDS, type Ink, type NotebookId } from '../src/contracts';
import { FIRST_ENEMIES, FIRST_RELICS } from '../src/run';
import { SIM_DEFAULTS, type SimPolicy } from '../src/battle/simulate';
import { simulateRun, type Buyer, type RunReport } from '../src/run/simulate';

interface Job {
  readonly notebook: NotebookId;
  readonly ink: Ink;
  readonly seed: number;
  readonly buyer: Buyer;
}
interface Done extends Job {
  readonly report: RunReport;
}

const [runs = '40', books = NOTEBOOK_IDS.join(), inks = INKS.join(), pool = 'all', policy = 'careful', endless = '-', foes = 'all'] = process.argv.slice(2);
const MAX_SHARDS = 12;
const enemyPool = foes === 'first' ? FIRST_ENEMIES : ENEMY_IDS;
const relicPool = pool === 'first' ? FIRST_RELICS : RELIC_IDS;

const BUYERS: readonly Buyer[] = ['spender', 'saver', 'technician'];
const play = (job: Job): Done => ({
  ...job,
  report: simulateRun(job.buyer, job.seed, { ...SIM_DEFAULTS, setup: { notebook: job.notebook, ink: job.ink, relicPool, enemyPool }, policy: policy as SimPolicy, endless: endless === 'endless' }),
});

if (process.send !== undefined && process.env.JOBS_SHARD !== undefined) {
  process.send((JSON.parse(process.env.JOBS_SHARD) as Job[]).map(play), () => process.disconnect?.());
} else {
  const jobs = books.split(',').flatMap((notebook) => inks.split(',').flatMap((ink) => Array.from({ length: Number(runs) }, (_, i): Job => ({ notebook: notebook as NotebookId, ink: Number(ink) as Ink, seed: i + 1, buyer: BUYERS[i % BUYERS.length]! }))));
  const shards = Math.max(1, Math.min(MAX_SHARDS, availableParallelism() - 2, jobs.length));
  const parts = await Promise.all(
    Array.from({ length: shards }, (_, k) => new Promise<Done[]>((resolve, reject) => {
      const env = { ...process.env, JOBS_SHARD: JSON.stringify(jobs.filter((_, i) => i % shards === k)) };
      const child = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { env });
      child.once('message', (r) => resolve(r as Done[]));
      child.once('error', reject);
      child.once('exit', (code) => (code === 0 ? undefined : reject(new Error(`processo terminou com ${code}`))));
    })),
  );
  const all = parts.flat();
  const pct = (rs: readonly RunReport[]): string => `${Math.round((100 * rs.filter((r) => r.won).length) / rs.length)}`;
  console.log(`% de campanhas vencidas: total (gasta tudo/guarda/técnicas primeiro), ${runs} runs por célula`);
  console.log(['caderno'.padEnd(12), ...inks.split(',').map((i) => `tinta ${i}`.padStart(22))].join(''));
  for (const notebook of books.split(',')) {
    const cells = inks.split(',').map((ink) => {
      const rs = all.filter((d) => d.notebook === notebook && d.ink === Number(ink));
      const by = BUYERS.map((b) => rs.filter((r) => r.buyer === b).map((d) => d.report));
      const pages = rs.flatMap((d) => (d.report.won ? [d.report.pages] : [])).sort((a, b) => a - b);
      return `${pct(rs.map((d) => d.report))} (${by.map(pct).join('/')}) ${endless !== 'endless' ? '' : `p${pages[Math.floor(pages.length / 2)] ?? '-'}`}`.padStart(22);
    });
    console.log([notebook.padEnd(12), ...cells].join(''));
    // Onde se cai: vitórias em cada luta, só na primeira tinta pedida.
    const rs = all.filter((d) => d.notebook === notebook && d.ink === Number(inks.split(',')[0])).map((d) => d.report);
    const stages = Array.from({ length: FIGHT_COUNT }, (_, i) => rs.filter((r) => r.moves.length > i));
    console.log(`  por luta: ${stages.map((reached, i) => `${Math.round((100 * reached.filter((r) => r.won || r.fight > i + 1).length) / Math.max(1, reached.length))}%`).join(' ')}`);
  }
  // Cada inimigo da campanha, nas runs em que apareceu: chance de passar e lances por luta.
  const fights = all.flatMap(({ report: r }) => r.foes.slice(0, FIGHT_COUNT).map((foe, i) => ({ foe, passed: r.won || r.fight > i + 1, moves: r.moves[i]! })));
  for (const foe of ENEMY_IDS) {
    const met = fights.filter((f) => f.foe === foe);
    if (met.length > 0) console.log(`  ${foe.padEnd(12)} passa ${Math.round((100 * met.filter((f) => f.passed).length) / met.length)}%  ${(met.reduce((n, f) => n + f.moves, 0) / met.length).toFixed(1)} lances  (${met.length} lutas)`);
  }
}

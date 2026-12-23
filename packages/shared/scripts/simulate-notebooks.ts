/**
 * Equilíbrio de cadernos e tintas (SPEC-018 §5.2), dividido em processos. Uso:
 *   npx tsx packages/shared/scripts/simulate-notebooks.ts [runs por célula=40] [cadernos] [tintas] [relíquias=all|first]  [combo|careful] [endless|-] [inimigos=all|first]
 * Ex.: `… 100 velho,contas 1,6`. Com `endless`, quem vence segue pelas páginas em branco.
 */
import { ENEMY_IDS, INKS, NOTEBOOK_IDS, RELIC_IDS, type Ink, type NotebookId } from '../src/contracts';
import { FIRST_ENEMIES, FIRST_RELICS } from '../src/run';
import { SIM_DEFAULTS, type SimPolicy } from '../src/battle/simulate';
import { simulateRun, type Buyer, type RunReport } from '../src/run/simulate';
import { inShards } from './shards';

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
const enemyPool = foes === 'first' ? FIRST_ENEMIES : ENEMY_IDS;
const relicPool = pool === 'first' ? FIRST_RELICS : RELIC_IDS;

const BUYERS: readonly Buyer[] = ['spender', 'saver', 'technician'];
const play = (job: Job): Done => ({
  ...job,
  report: simulateRun(job.buyer, job.seed, { ...SIM_DEFAULTS, setup: { notebook: job.notebook, ink: job.ink, relicPool, enemyPool }, policy: policy as SimPolicy, endless: endless === 'endless' }),
});

const all = await inShards(import.meta.url, () => books.split(',').flatMap((notebook) => inks.split(',').flatMap((ink) => Array.from({ length: Number(runs) }, (_, i): Job => ({ notebook: notebook as NotebookId, ink: Number(ink) as Ink, seed: i + 1, buyer: BUYERS[i % BUYERS.length]! })))), play);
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
  // Onde se cai: vitórias em cada etapa, só na primeira tinta pedida.
  const rs = all.filter((d) => d.notebook === notebook && d.ink === Number(inks.split(',')[0])).flatMap((d) => d.report.fights);
  console.log(`  por etapa: ${[0, 1, 2].map((stage) => (['minion', 'elite', 'boss'] as const).map((rank) => rs.filter((f) => f.stage === stage && f.rank === rank)).map((fs) => `${Math.round((100 * fs.filter((f) => f.won).length) / Math.max(1, fs.length))}%`).join('/')).join('  ')}`);
}

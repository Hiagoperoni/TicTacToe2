/**
 * Equilíbrio do mapa (SPEC-023 §5.2), dividido em processos. Uso:
 *   npx tsx packages/shared/scripts/simulate-map.ts [runs por variante=200] [variantes…]
 * Uma variante é uma lista de `chave=valor` separada por vírgulas; sem nenhuma, a run padrão:
 *   route=minion|shop|mixed  risk=calm|dangerous|any  gift=<folha>:<nível>  buyer=…  foes=first|all
 *   player=careful|medium  ink=1…  notebook=<caderno>; `player=medium` compra como `medium`: é a pessoa comum
 * Ex.: `… 200 route=minion route=shop gift=straight:3`
 */
import { ENEMY_IDS, RELIC_IDS, type Ink, type NotebookId, type RunState, type SheetId, type SheetLevel } from '../src/contracts';
import { SIM_DEFAULTS, type SimPolicy } from '../src/battle/simulate';
import { FIRST_ENEMIES, FIRST_RELICS } from '../src/run';
import { simulateRun, type Buyer, type Risk, type Route, type RunReport } from '../src/run/simulate';
import { inShards } from './shards';

const [runs = '200', ...asked] = process.argv.slice(2);
const variants = asked.length === 0 ? ['route=mixed'] : asked;
const BUYERS: readonly Buyer[] = ['spender', 'saver', 'technician'];

interface Job { readonly variant: string; readonly seed: number }

function play({ variant, seed }: Job): Job & { readonly report: RunReport } {
  const o = Object.fromEntries(variant.split(',').map((kv) => kv.split('='))) as Record<string, string>;
  const [sheet, level] = o.gift?.split(':') ?? [];
  const gift = sheet === undefined ? undefined : (run: RunState): RunState => ({ ...run, sheets: { ...run.sheets, [sheet as SheetId]: Number(level) as SheetLevel } });
  const all = o.foes !== 'first';
  return {
    variant,
    seed,
    report: simulateRun((o.buyer as Buyer) ?? (o.player === 'medium' ? 'medium' : BUYERS[seed % 3]!), seed, {
      ...SIM_DEFAULTS,
      policy: (o.player as SimPolicy) ?? 'careful',
      route: (o.route as Route) ?? 'mixed',
      risk: (o.risk as Risk) ?? 'any',
      setup: { ...(o.ink === undefined ? {} : { ink: Number(o.ink) as Ink }), ...(o.notebook === undefined ? {} : { notebook: o.notebook as NotebookId }), relicPool: all ? RELIC_IDS : FIRST_RELICS, enemyPool: all ? ENEMY_IDS : FIRST_ENEMIES },
      ...(gift === undefined ? {} : { gift }),
    }),
  };
}

const done = await inShards(import.meta.url, () => variants.flatMap((variant) => Array.from({ length: Number(runs) }, (_, i): Job => ({ variant, seed: i + 1 }))), play);

const median = (ns: readonly number[]): number => [...ns].sort((a, b) => a - b)[Math.floor(ns.length / 2)] ?? 0;
const pct = (part: number, total: number): string => (total === 0 ? '-' : `${Math.round((100 * part) / total)}%`);

for (const variant of variants) {
  const rs = done.filter((d) => d.variant === variant).map((d) => d.report);
  const won = rs.filter((r) => r.won);
  console.log(`\n# ${variant}: ${pct(won.length, rs.length)} vencidas (${rs.length}) | lances ${median(won.map((r) => r.fights.reduce((n, f) => n + f.moves, 0)))} | lutas ${median(won.map((r) => r.fights.length))} | juros ${(rs.reduce((n, r) => n + r.interest, 0) / rs.length).toFixed(1)} | maior golpe ${median(rs.map((r) => r.best))}`);
  const fights = rs.flatMap((r) => r.fights);
  const line = (name: string, fs: typeof fights): string => `${name} ${pct(fs.filter((f) => f.won).length, fs.length)} ${median(fs.map((f) => f.moves))}l −${(fs.reduce((n, f) => n + f.lifeLost, 0) / Math.max(1, fs.length)).toFixed(1)}v`;
  for (const stage of [0, 1, 2]) console.log(`  etapa ${stage + 1}: ${(['minion', 'elite', 'boss'] as const).map((rank) => line(rank, fights.filter((f) => f.stage === stage && f.rank === rank))).join(' | ')}`);
  console.log(`  chefes: ${ENEMY_IDS.map((id) => line(id, fights.filter((f) => f.rank === 'boss' && f.foe === id))).join(' | ')}`);
}
